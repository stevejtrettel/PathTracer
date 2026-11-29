import OIDN, {autoExposure, DENOISE_HALO, MODEL_REVISION} from '../denoise/OIDN.js';
import {cropRGBA, encodePFM, encodeImage} from './images.js';

export function planHD(width, height, maxTile = 4000, denoise = false, limit = 16384){
    if(![width, height].every(v => Number.isFinite(v) && v >= 1)) throw new Error('Invalid image dimensions');
    maxTile = Number.isFinite(maxTile) && maxTile > 0 ? Math.floor(maxTile) : 4000;
    // Bound readback/input memory too, not just the network's working tiles.
    maxTile = Math.min(maxTile, limit - (denoise ? 2 * DENOISE_HALO + 32 : 0), denoise ? 2048 : 4000);
    if(maxTile < 1) throw new Error('GPU texture limit is too small');
    const root = Math.max(1, Math.ceil(Math.max(width, height) / maxTile));
    if(root > Math.min(width, height)) throw new Error('Image aspect is too extreme for square-grid export');
    return {root, N: root * root, tileW: Math.ceil(width / root), tileH: Math.ceil(height / root)};
}

export function tileWindow(width, height, root, index, halo){
    const col = Math.floor(index / root), bottom = index % root;
    const x = Math.floor(col * width / root), y = Math.floor(bottom * height / root);
    const right = Math.floor((col + 1) * width / root), top = Math.floor((bottom + 1) * height / root);
    // Align the network's pooling grid in every window to the final image.
    const x0 = Math.max(0, Math.floor((x - halo) / 16) * 16);
    const y0 = Math.max(0, Math.floor((y - halo) / 16) * 16);
    const x1 = Math.min(width, Math.ceil((right + halo) / 16) * 16);
    const y1 = Math.min(height, Math.ceil((top + halo) / 16) * 16);
    return {x: x0, y: y0, width: x1 - x0, height: y1 - y0,
        crop: {x: x - x0, y: y - y0, width: right - x, height: top - y},
        col, row: root - 1 - bottom, outputX: x, outputY: height - top};
}

export default class HDRender {
    constructor(pt, width, height, spp, opts){
        this.pt = pt; this.width = width; this.height = height; this.spp = spp;
        this.denoise = opts.denoise ?? pt.denoise.auto;
        if(this.denoise && !OIDN.supported) throw new Error('Denoising needs WebGPU');
        this.model = pt.denoise.model;
        this.format = opts.format ?? (this.denoise ? 'png16' : 'png8');
        this.guideSamples = pt.denoise.guideSamples; this.guideSky = pt.denoise.guideSky;
        this.exposure = pt.display.material.uniforms.exposure.value;
        // One scale for ALL tiles; estimate from the full-frame preview, never
        // independently from tiles. Explicit scale makes a later tile rerender reproducible.
        this.inputScale = opts.inputScale > 0 ? opts.inputScale : (pt.frameCount > 0 ? autoExposure(pt.accumulate.read()) : 1);
        if(!Number.isFinite(this.inputScale)) throw new Error('Invalid denoiser input scale');
        if(this.denoise && opts.tile != null && !(opts.inputScale > 0)){
            throw new Error('For a denoised tile rerender, enter Input Scale from the original export JSON');
        }
        Object.assign(this, planHD(width, height, opts.maxTile, this.denoise, pt.maxTextureSize));
        this.start = opts.tile == null ? 0 : Math.min(this.N - 1, Math.max(0, Math.round(opts.tile)));
        this.stopAfter = opts.tile == null ? this.N : this.start + 1;
        this.index = this.start; this.active = true; this.phase = 'trace';
        this.samplesDone = 0; this.startTime = performance.now(); this.tiles = [];
    }

    async initialize(){
        this.phase = 'preparing';
        if(this.denoise){
            this.pt.denoise.net ??= new OIDN();
            await this.pt.denoise.net.prepare(this.model);
        }
        if(this.active) this.beginTile();
    }

    beginTile(){
        const pt = this.pt;
        this.window = tileWindow(this.width, this.height, this.root, this.index, this.denoise ? DENOISE_HALO : 0);
        pt.resize({x: this.window.width, y: this.window.height});
        pt.tracer.updateUniforms({renderPanel: false, renderWindow: true,
            imageResolution: {x: this.width, y: this.height}, imageOffset: {x: this.window.x, y: this.window.y},
            panelToRender: this.index});
        pt.reset(); this.phase = 'trace';
    }

    afterFrame(){
        this.samplesDone++;
        if(this.pt.frameCount < this.spp) return;
        this.phase = 'finishing';
        this.completeTile().catch(err => {
            if(!this.active) return;
            this.pt.exportError = `HD export failed: ${err.message}`;
            this.pt.stopHDRender();
        });
    }

    async completeTile(){
        const pt = this.pt, snapshot = pt.denoise.capture(), w = this.window;
        const base = `hd_${this.spp}spp_${this.root}x${this.root}_r${w.row}c${w.col}`;
        const raw = cropRGBA(snapshot.color, snapshot.width, w.crop);
        // Save a float32 recovery master BEFORE attempting the network.
        if(this.denoise) pt.download(encodePFM(raw, w.crop.width, w.crop.height), `${base}_raw.pfm`);
        let pixels = raw;
        if(this.denoise){
            const result = await pt.denoise.finish(this.model, {inputScale: this.inputScale});
            if(!this.active) return;
            pixels = cropRGBA(result.pixels, snapshot.width, w.crop);
        }
        const blob = await encodeImage(pixels, w.crop.width, w.crop.height, this.format, this.exposure);
        if(!this.active) return;
        const name = `${base}${this.denoise ? '_denoised_' + this.model : ''}`;
        pt.download(blob, name + '.png');
        if(this.denoise) pt.download(encodePFM(pixels, w.crop.width, w.crop.height), name + '.pfm');
        pt.download(new Blob([JSON.stringify({...snapshot.metadata, width: w.crop.width, height: w.crop.height,
            finalWidth: this.width, finalHeight: this.height, window: w, inputScale: this.inputScale,
            model: this.denoise ? this.model : null, guideSamples: this.guideSamples, guideSky: this.guideSky,
            format: this.format, exposure: this.exposure, oidnWeb: '0.4.0', modelRevision: MODEL_REVISION}, null, 2)], {type: 'application/json'}), name + '.json');
        this.tiles.push({blob, x: w.outputX, y: w.outputY});
        this.index++;
        if(this.index < this.stopAfter){ this.beginTile(); return; }
        // PNG16 stitching preserves all 16 bits; tile masters survive a failed
        // full-image allocation or compression.
        if(this.N > 1 && this.start === 0 && this.stopAfter === this.N){
            this.phase = 'stitching'; await pt._stitchHD(this);
        }
        if(this.active) pt.stopHDRender();
    }
}
