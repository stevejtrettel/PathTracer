import ComputeShader from "./ComputeShader.js";
import KeyControls from "./KeyControls.js";
import OrbitControls from "./OrbitControls.js";
import {fitAspect} from "./gui/widgets.js";
import {parseHDR} from "./hdr.js";
import Denoise from "./denoise/Denoise.js";
import {MODEL_REVISION, autoExposure} from "./denoise/OIDN.js";
import HDRender, {planHD} from "./export/HDRender.js";
import {downloadBlob, encodePFM, encodeImage, stitchPNG16} from "./export/images.js";


//while the camera is moving the live view traces at (at most) this fraction of
//the canvas, and returns to its chosen scale this long after the last move
const MOTION_SCALE    = 0.25;
const MOTION_SETTLE_MS = 250;


//class to run the path tracer from
class PathTracer{
    constructor(shaders, settings, res={x:window.innerWidth,y:window.innerHeight}) {

        this.settings = settings;
        this.revision = 0;
        this.exportError = '';
        this.download = downloadBlob; //one boundary for downloads (also used by tests)

        //set up for autosave (live view)
        this.autoSave = false;
        this.autoSaveSPP = 100000;

        //HD tile render state (null when idle); see startHDRender()
        this.hd = null;

        //live-view render scale (Render tab: Full/Half/Quarter). Lives here, not
        //in the UI, so that resize() — including the one that ends an HD render —
        //keeps it.
        this.viewScale = 1;

        //the canvas's width/height ratio (null = fill the window): the Render
        //tab's Aspect, kept so a window resize can re-fit to it
        this.aspect = settings.aspect ?? null;

        //fast preview while moving: trace at MOTION_SCALE while the camera moves,
        //back to viewScale once it settles (see noteMotion / _settleMotion).
        //OFF unless the scene's settings ask for it (previewWhileMoving: true) —
        //the resolution drop is distracting; the Render tab can toggle it live.
        this.previewWhileMoving = settings.previewWhileMoving ?? false;
        this.moving = false;
        this.lastMotion = 0;

        //hold the live view: paused, or finished at stopAt samples (0 = never).
        //The last image stays up; an HD render is never held.
        this.paused = false;
        this.stopAt = 0;
        //a size change that arrived during a hold, waiting for it to end (see _applyScale)
        this.scalePending = false;

        //wall-clock of the previous frame, for frame-rate-independent flying
        this.lastFrameTime = performance.now();

        //true while an HD render is in progress: locks the inputs that would
        //restart accumulation (camera keys + GUI knobs) so a stray touch can't
        //wreck a long tiled export. Live-view tweaking is unaffected.
        this.rendering = false;

        //raw WebGL2 canvas + context. preserveDrawingBuffer keeps toDataURL
        //working for saveImage; float render targets need EXT_color_buffer_float.
        this.canvas = document.createElement('canvas');
        //(no antialias / depth: every pass is one full-screen triangle, so a
        //multisampled, depth-buffered backbuffer changes no pixel and only costs
        //memory — hundreds of MB at a 4000px HD tile)
        this.gl = this.canvas.getContext('webgl2', {preserveDrawingBuffer: true, antialias: false, depth: false});
        if(!this.gl || !this.gl.getExtension('EXT_color_buffer_float')){
            const msg = !this.gl
                ? 'WebGL2 is not available in this browser.'
                : 'float render targets (EXT_color_buffer_float) are not supported.';
            const div = document.createElement('div');
            div.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#111;color:#eee;font:16px system-ui;z-index:99';
            div.textContent = 'PathTracer cannot start: ' + msg;
            document.body.appendChild(div);
            throw new Error(msg);
        }
        document.body.appendChild(this.canvas);
        this.maxTextureSize = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE);
        this.size = res;
        this._setCanvasSize(res);

        //the control system
        this.controls = new KeyControls(this.settings.location);

        //the shaders
        //(render targets: the tracer's output is only read by accumulate -> 1;
        //accumulate reads its own last frame -> 2; display draws to the screen -> 0.
        //At a 4000px HD tile each RGBA32F target is ~180MB, so this matters.)
        this.tracer = new ComputeShader(shaders.tracer, this.gl, res, 1);
        this.accumulate = new ComputeShader(shaders.accumulate, this.gl, res, 2);
        this.display = new ComputeShader(shaders.display, this.gl, res, 0);
        //display-time knobs (exposure): their starting values
        for(let [name, u] of Object.entries(shaders.tracer.displayUniforms ?? {})){
            this.display.updateUniforms({[name]: u.value});
        }

        //the sky sampler needs a real texture; the uniforms were assembled before
        //the gl context existed, so build it here from the scene's sky descriptor
        //(1x1 white until an image loads — see buildSky / _makeSkyTexture).
        this.tracer.updateUniforms({sky: this._makeSkyTexture(shaders.tracer.sky)});

        //denoised versions of the paused picture (js/denoise/Denoise.js)
        this.denoise = new Denoise(this, shaders.accumulate);

        //mouse orbit (adapted from the PathTracerGLSL repo): drag orbits the
        //look-point, pinch dollies. Writes the same position/facing the keyboard
        //uses, so the two compose. Suspended during an HD render (the lock).
        //the shader shifts every camera by the legacy CAMERA_OFFSET
        //(glsl/tracer/2Space/camera.glsl); subtract it here so the orbit
        //pivot's VISUAL location is the scene target (the origin by default)
        const CAMERA_OFFSET = [-2, 0, 6];
        const target = (this.settings.target ?? [0, 0, 0]).map((t, i) => t - CAMERA_OFFSET[i]);

        this.orbitEnabled = true;
        this.orbit = new OrbitControls(this.canvas, this.controls, {
            onChange: () => this.cameraMoved(),
            target:   target,
            enabled:  () => this.orbitEnabled && !this.rendering,
        });
    }

    //set the canvas backing-store size and its on-screen (CSS) size to match
    _setCanvasSize(res){
        this.canvas.width  = res.x;
        this.canvas.height = res.y;
        this.canvas.style.width  = res.x + 'px';
        this.canvas.style.height = res.y + 'px';
    }

    //build the sky WebGLTexture from a descriptor ({mode, src, color1, color2}).
    //1x1 white so the sampler is always complete; for image mode the file loads
    //and replaces it, then restarts accumulation:
    //  .hdr  -> parseHDR, RGBA32F (linear, unbounded; skyLinear tells the shader)
    //  other -> an <img>, RGBA8 with no sRGB decode (the shader does SRGBToLinear)
    //Either way the window gets a 'pt-sky-ready' event when the sky is final
    //(right away for solid/gradient skies) — the render-diff tool waits on it.
    _makeSkyTexture(desc){
        let gl = this.gl;
        let tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        let ready = () => window.dispatchEvent(new Event('pt-sky-ready'));
        if(desc && desc.src && /\.hdr$/i.test(desc.src)){
            fetch(desc.src)
                .then((r) => { if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
                .then((buffer) => {
                    let {width, height, data} = parseHDR(buffer);
                    gl.bindTexture(gl.TEXTURE_2D, tex);
                    //full float when it can be filtered: an unclipped sun runs past
                    //half float's largest value (65504), and RGBA16F stores that as
                    //Inf — the accumulator drops such samples, so the sun went
                    //black and lit nothing. Without the extension, clamp into range.
                    let full = !!gl.getExtension('OES_texture_float_linear');
                    if(!full){ for(let i = 0; i < data.length; i++){ data[i] = Math.min(data[i], 65504); } }
                    //rows already bottom-to-top (parseHDR), so no flipY here
                    gl.texImage2D(gl.TEXTURE_2D, 0, full ? gl.RGBA32F : gl.RGBA16F, width, height, 0, gl.RGBA, gl.FLOAT, data);
                    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);   //the shader reads level 0 only
                    this.tracer.updateUniforms({skyLinear: true});
                    this.reset();
                })
                .catch((err) => console.error(`sky .hdr failed to load: ${desc.src} (${err.message ?? err})`))
                .finally(ready);
        }
        else if(desc && desc.src){
            let img = new Image();
            img.onload = () => {
                gl.bindTexture(gl.TEXTURE_2D, tex);
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
                gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
                this.reset();
                ready();
            };
            img.onerror = () => { console.error('sky image failed to load: ' + desc.src); ready(); };
            img.src = desc.src;
        }
        else {
            ready();
        }
        return tex;
    }

    //samples accumulated so far (the tracer's frame counter)
    get frameCount(){
        return this.tracer.material.uniforms.frameNumber.value;
    }

    //the camera pose changed (keys or mouse): push it and start the average over
    cameraMoved(){
        this.tracer.updateUniforms({
            facing: this.controls.facing,
            location: this.controls.position,
        });
        this.reset();
        this.noteMotion();
    }

    //per-frame input: fly on held keys (distance per SECOND, so heavy scenes
    //don't fly slower), and let the motion preview settle once movement stops
    handleInput(){
        let now = performance.now();
        //capped, so one slow frame (a shader compile, a hitch) can't fling the camera
        let dt = Math.min((now - this.lastFrameTime) / 1000, 0.1);
        this.lastFrameTime = now;

        if(!this.rendering && this.controls.isPressed()){
            this.controls.update(dt);
            this.cameraMoved();
        }
        this._settleMotion(now);
    }

    //advance the frame counters (one more sample per pixel)
    tick(){
        this.tracer.material.uniforms.frameNumber.value +=1.;
        this.accumulate.material.uniforms.frameNumber.value += 1.;
    }

    //is the live view on hold (paused, or done at stopAt samples)?
    get holding(){
        if(this.hd && this.hd.active) return this.hd.phase !== 'trace';
        return this.paused || this.denoise.busy || (this.stopAt > 0 && this.frameCount >= this.stopAt);
    }


    newFrame(){

        this.handleInput();

        //on hold: nothing new to trace, but redraw the last average (so display-
        //time knobs like exposure still apply). A denoise in progress makes its
        //guide images here, a frame at a time.
        if(this.holding){
            this.denoise.step();
            this.display.renderToScreen();
            return;
        }
        //tracing again: the paused picture, and anything denoised from it, is gone
        this.denoise.release();
        //the hold just ended with a size change still waiting: apply it, from scratch
        if(this.scalePending){
            this._applyScale();
            this.reset();
        }

        this.tick();

        //render a new frame
        this.tracer.render();
        this.accumulate.updateUniforms({newTex: this.tracer.getData()} );

        //accumulate it
        this.accumulate.render();
        this.accumulate.updateUniforms({accTex: this.accumulate.getData()} );
        this.display.updateUniforms({accTex: this.accumulate.getData()} );
        const finished = this.denoise.afterFrame();   //completion for this exact picture

        //display it
         this.display.renderToScreen();

        if(this.hd?.active){ this.hd.afterFrame(); return; }
        if(this.autoSave && this.autoSaveSPP > 0 && this.frameCount % this.autoSaveSPP === 0){
            if(finished){
                finished.then(result => this.saveFinished(result)).catch(err => this._exportFailed(err));
            } else this.saveImage();
        }
    }

    _exportFailed(err){
        if(err.name !== 'AbortError') this.exportError = err.message;
    }

    async denoiseAndSave(){
        if(this.rendering) return;
        this.exportError = '';
        const exposure = this.display.material.uniforms.exposure.value;
        try { await this.saveFinished(await this.denoise.finish(), 'png16', exposure); }
        catch(err){ this._exportFailed(err); }
    }

    async saveFinished({snapshot, pixels, model}, format = 'png16', exposure = snapshot.metadata.exposure){
        const name = `${snapshot.spp}spp_${snapshot.width}x${snapshot.height}_denoised_${model}`;
        const blob = await encodeImage(pixels, snapshot.width, snapshot.height, format, exposure);
        //Don't save an old camera after a reset while encoding.
        if(snapshot !== this.denoise.snapshot) throw new DOMException('The rendered picture changed', 'AbortError');
        this.download(encodePFM(snapshot.color, snapshot.width, snapshot.height), name + '_raw.pfm');
        this.download(blob, name + '.png');
        this.download(encodePFM(pixels, snapshot.width, snapshot.height), name + '.pfm');
        this.download(new Blob([JSON.stringify({...snapshot.metadata, model, format,
            guideSamples: this.denoise.guideSamples, guideSky: this.denoise.guideSky, exposure,
            inputScale: autoExposure(snapshot.color), oidnWeb: '0.4.0', modelRevision: MODEL_REVISION}, null, 2)],
            {type: 'application/json'}), name + '.json');
        return blob;
    }

    saveLinear(){
        if(this.frameCount < 1 || this.rendering) return;
        const snapshot = this.denoise.capture();
        this.download(encodePFM(snapshot.color, snapshot.width, snapshot.height), `${snapshot.spp}spp_raw.pfm`);
    }


    reset(){
        this.revision++;
        this.tracer.updateUniforms({frameNumber:0});
        this.accumulate.updateUniforms({frameNumber:0});
        //a new average: anything denoised from the old one is stale
        this.denoise.restart();
    }


    //download the canvas as <label>.png (default: spp + timestamp). Returns a
    //promise of the PNG blob. toBlob snapshots the canvas now and encodes off the
    //main thread — unlike toDataURL, which blocks and builds a huge string at HD
    //tile sizes.
    saveImage(label){

        let name = label;
        if(!name){
            const date = new Date();
            let day = date.getDate();
            let month = date.getMonth() + 1;
            let hour = String(date.getHours()).padStart(2, '0');
            let minute = String(date.getMinutes()).padStart(2, '0');
            let kind = this.denoise.showing !== 'raw' ? ` denoised ${this.denoise.showing}` : '';
            name = `${this.frameCount}spp${kind} pathtrace ${month}-${day}-${hour}${minute}`;
        }

        return new Promise((resolve) => {
            this.canvas.toBlob((blob) => {
                if(!blob){ console.error(`saveImage: could not encode ${name}.png`); resolve(null); return; }
                this.download(blob, name + '.png');
                resolve(blob);
            }, 'image/png');
        });
    }


    //assemble the saved tiles of a finished HD render into the full image and
    //download it too. The tiles are already on disk, so if this fails (browsers
    //cap a canvas at ~16k px a side / ~268M px) nothing is lost but convenience.
    async _stitchHD(hd){
        try {
            let tiles = hd.tiles;
            const suffix = hd.denoise ? '_denoised_' + hd.model : '';
            if(hd.format === 'png16'){
                const blob = await stitchPNG16(tiles, hd.width, hd.height, () => !hd.active);
                if(hd.active) this.download(blob, `hd_${hd.spp}spp_${hd.width}x${hd.height}${suffix}.png`);
                return;
            }
            let canvas = document.createElement('canvas');
            canvas.width  = hd.width;
            canvas.height = hd.height;
            let g = canvas.getContext('2d');
            if(!g) throw new Error(`a ${canvas.width}×${canvas.height} canvas is too large for this browser`);
            for(let t of tiles){
                let bmp = await createImageBitmap(t.blob);
                g.drawImage(bmp, t.x, t.y);
                bmp.close();
            }
            let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
            if(!blob) throw new Error(`could not encode a ${canvas.width}×${canvas.height} image`);
            if(hd.active) this.download(blob, `hd_${hd.spp}spp_${canvas.width}x${canvas.height}${suffix}.png`);
        } catch(err){
            if(err.name !== 'AbortError') this.exportError = `Stitch failed; individual tiles are saved: ${err.message ?? err}`;
        }
    }


    //Plan a square grid within the requested tile size and memory limits.
    //Integer boundaries cover the exact final dimensions, including odd sizes.
    planHD(finalW, finalH, maxTile = 4000, denoise = false){
        return planHD(finalW, finalH, maxTile, denoise, this.maxTextureSize);
    }

    startHDRender(finalW, finalH, spp, opts = {}){
        if(this.rendering) return;
        this.exportError = '';
        try {
            if(![finalW, finalH, spp].every(v => Number.isFinite(v) && v > 0)){
                throw new Error('Width, height and samples must be positive finite numbers');
            }
            const hd = new HDRender(this, Math.max(1, Math.round(finalW)), Math.max(1, Math.round(finalH)), Math.max(1, Math.round(spp)), opts);
            this.rendering = true; this.moving = false;
            this.hd = hd;
            //Fail missing assets/adapters before spending hours rendering tiles.
            hd.initialize().catch(err => {
                if(!hd.active) return;
                this.exportError = err.message; this.stopHDRender();
            });
        } catch(err){ this.exportError = err.message; this.stopHDRender(); }
    }

    //progress of the running HD render: samples done / total, and an ETA in
    //seconds from the average time per sample so far (null until measurable)
    hdProgress(){
        let hd = this.hd;
        if(!hd || !hd.active) return null;
        let total = hd.spp * (hd.stopAfter - hd.start);
        let secs  = (performance.now() - hd.startTime) / 1000;
        let eta   = hd.samplesDone > 0 ? secs / hd.samplesDone * (total - hd.samplesDone) : null;
        return {done: hd.samplesDone, total, eta: hd.phase === 'trace' ? eta : null, phase: hd.phase};
    }

    //end an HD render: on natural completion (all tiles saved) OR user cancel.
    //Clears the tile state, unlocks the controls, and restores the live view.
    //Safe to call when idle (no-op).
    stopHDRender(){
        if(!this.rendering) return;
        if(this.hd){ this.hd.active = false; this.hd.tiles = []; }
        this.hd = null;
        this.rendering = false;
        this.paused = false;
        this.denoise.restart();
        this.tracer.updateUniforms({renderPanel: false, renderWindow: false, panelToRender: 0});
        //The completed tile must not become the first sample of the live view,
        //including when the window happens to have the same dimensions.
        this.resize(fitAspect(this.aspect));
        this.reset();
    }

    //res is the canvas size (the traced size follows from it: see _applyScale)
    resize(res){
        this.size = res;
        this._setCanvasSize(res);
        this.display.setSize(res);
        this._applyScale();
    }

    //size the tracer + accumulation for the current canvas. The live view may
    //trace at a fraction of it — the Render tab's Scale, or MOTION_SCALE while
    //the camera moves — and the display stretches it up; HD tiles never do.
    _applyScale(){
        //ON HOLD (paused, or stopped at N) the finished average is what is on
        //screen, and resizing the targets clears it: a paused view went black on
        //a window resize or a Scale/Aspect change. So leave them alone — the
        //display stretches the old average over the new canvas — and let newFrame
        //apply the size when the hold ends. Never deferred during an HD render
        //(rendering is set before its resize): tiles must trace at their own size.
        if(this.holding && !this.rendering){
            this.scalePending = true;
            return;
        }
        this.scalePending = false;
        let s = this.rendering ? 1
              : this.moving    ? Math.min(this.viewScale, MOTION_SCALE)
              :                  this.viewScale;
        let r = {x: Math.max(1, Math.floor(s * this.size.x)), y: Math.max(1, Math.floor(s * this.size.y))};
        this.tracer.setSize(r);
        this.accumulate.setSize(r);
    }

    //the Render tab's Scale (1, 0.5, 0.25)
    setViewScale(scale){
        this.viewScale = scale;
        this._applyScale();
        this.reset();
    }

    //the Render tab's Aspect (width/height, null = fill the window)
    setAspect(aspect){
        this.aspect = aspect;
        this.fitToWindow();
    }

    //fit the canvas to the window at the current aspect (window resize, Aspect,
    //end of an HD render). Not during an HD render: tiles have their own size.
    //A fit that changes nothing (a resize event that kept the size) keeps the
    //render going.
    fitToWindow(){
        if(this.rendering) return;
        let res = fitAspect(this.aspect);
        if(res.x === this.size.x && res.y === this.size.y) return;
        this.resize(res);
        this.reset();
    }

    //the camera just moved: drop to the motion preview scale (if enabled)
    noteMotion(){
        this.lastMotion = performance.now();
        if(this.previewWhileMoving && !this.moving && !this.rendering){
            this.moving = true;
            this._applyScale();
        }
    }

    //back to the full view scale once the camera has been still for a moment
    _settleMotion(now){
        if(this.moving && now - this.lastMotion > MOTION_SETTLE_MS){
            this.moving = false;
            this._applyScale();
            this.reset();
        }
    }

    printLocation(){
        return this.controls.printLocation();
    }



}


export default PathTracer;
