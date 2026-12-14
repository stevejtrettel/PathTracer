import Denoiser from './denoise/Denoiser.js';
import {View} from "./views.js";
import Display from "./Display.js";
import Film, {Sampler} from "./Film.js";
import Guides from "./Guides.js";
import SampleBatch from "./SampleBatch.js";
import {showError} from "./gui/ErrorOverlay.js";
import Controls from "./Controls.js";
import {fitAspect, downloadBlob} from "./browser.js";
import {makeSkyTexture} from "./sky.js";
import {sceneName} from "./saveSettings.js";


// Wait this long after the last move before returning to Render.
const MOTION_SETTLE_MS = 200;
const PREVIEW_STORE    = 'pt-preview-moving';

function loadPreviewPref(){
    try {
        const saved = localStorage.getItem(PREVIEW_STORE);
        if(saved === '0') return null;
        if(saved === '1') return View.PREVIEW;
    } catch { /* storage unavailable */ }
    return View.OPTICAL_PREVIEW;
}


//class to run the path tracer from
class PathTracer{
    constructor(shaders, camera, {aspect, target, sceneOptions, view = View.RENDER}){

        this.camera = camera;
        this.aspect = aspect ?? null;
        this.sceneOptions = sceneOptions;
        const res = fitAspect(this.aspect);

        // Automatic saves count Render samples in Live and while locked.
        //  saveEvery > 0   save a PNG every N samples and keep going
        //  stopAt    > 0   save once at N samples and pause (keeping the image)
        this.saveEvery = 0;
        this.stopAt    = 0;

        // Either preview can stand in for Render during camera movement.
        this.motionView = loadPreviewPref();
        this.moving = false;
        this.lastMotion = 0;

        // Keep the original pixels until Resume, even if the window changes.
        this.paused = false;
        this.resetPending = false;
        this.skyReady = false;
        this.pendingSize = null;

        //when the last frame was, so flying goes by seconds and not by frames
        this.lastFrameTime = performance.now();

        this.batch = new SampleBatch();

        // Lock the composition independently of pausing or changing size.
        this.rendering = false;

        //the canvas and its WebGL2 context. preserveDrawingBuffer lets the
        //image be saved; the float buffers need EXT_color_buffer_float.
        //(no antialias or depth: every pass draws one full-screen triangle)
        this.canvas = document.createElement('canvas');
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
        this._setCanvasSize(res);

        this.tracer = new Sampler(shaders.tracer, this.gl, res);
        this.selectedView = view;   // the user's choice, even during a temporary preview
        this.render = new Film(this.tracer);
        this.preview = new Film(this.tracer);
        this.guides = new Guides(this.tracer);
        this.denoiser = new Denoiser();
        this.preferDenoised = false;
        this.display = new Display(shaders.display, this.gl, res);

        // Never accumulate or save the placeholder sky.
        const sky = makeSkyTexture(this.gl, shaders.sky, () => { this.skyReady = true; });
        this.tracer.updateUniforms({sky});
        this.canvas.addEventListener('webglcontextlost', () => {
            this.paused = true;
            this.denoiser.reset();
            showError('WebGL context lost', 'Reload the page and try a smaller size.');
        });

        //unified keyboard + mouse camera controls
        this.controls = new Controls(this.canvas, this.camera, {
            target,
            pick:    (x, y) => this.pickPoint(x, y),
            fov:     () => this.tracer.values.fov,
            locked:  () => this.rendering || this.paused,
            onMove:  () => this.cameraMoved(),
            onFocus: null,   //wired by UI.js so Focus Distance slider stays in sync
        });
    }

    //set the canvas's size in pixels, and on screen to match
    _setCanvasSize(res){
        this.canvas.width  = res.x;
        this.canvas.height = res.y;
        if(this.gl.drawingBufferWidth !== res.x || this.gl.drawingBufferHeight !== res.y){
            throw Error('Could not create the canvas at the requested size.');
        }
        this.fitCanvas();
    }

    // A locked image always fits the window, even at a different pixel size.
    fitCanvas(){
        const {width, height} = this.canvas;
        const box = this.rendering ? fitAspect(width / height) : {x: width, y: height};
        this.canvas.style.width = box.x + 'px';
        this.canvas.style.height = box.y + 'px';
    }

    //The uniforms already point at the camera's position and facing.
    cameraMoved(){
        this.reset();
        this.noteMotion();
    }

    //read the 3D surface point under a canvas click from the film's alpha
    //channel (first-hit world distance, 0 for sky)
    pickPoint(clientX, clientY){
        let rect = this.canvas.getBoundingClientRect();
        if(rect.width <= 0 || rect.height <= 0) return {hit: false, dist: 0, planeDist: 0, point: null};
        let u    = (clientX - rect.left) / rect.width;
        let v    = 1 - (clientY - rect.top) / rect.height;
        const source = this.display.source;
        const px = source?.samples ? source.image.readPixel(u, v) : null;
        let dist = px ? px[3] : 0;
        if(!(dist > 0) || !Number.isFinite(dist)) return {hit: false, dist: 0, planeDist: 0, point: null};

        let dir       = this.camera.rayDir(u, v, this.tracer.values.fov, rect.width / rect.height);
        let point     = this.camera.position.clone().addScaledVector(dir, dist);
        let fwd       = this.camera.forward();
        let planeDist = dist * (dir.x * fwd.x + dir.y * fwd.y + dir.z * fwd.z);
        return {hit: true, dist, planeDist, point};
    }

    //each frame: fly by the keys that are held, for the time since last frame.
    //returns {now, frameMs} with the uncapped frame interval for batch tuning
    handleInput(){
        let now     = performance.now();
        let frameMs = now - this.lastFrameTime;
        this.lastFrameTime = now;

        //(capped, so one slow frame cannot fling the camera)
        let dt = Math.min(frameMs / 1000, 0.1);
        if(this.controls.update(dt)){
            this.cameraMoved();
        }
        this._settleMotion(now);
        return {now, frameMs};
    }

    get samplesPerSec(){ return this.paused ? 0 : this.batch.rate; }

    togglePause(){
        if(this.denoiser.busy) return;
        this.controls.releaseAll();
        this.paused = !this.paused;
        if(!this.paused) this.preferDenoised = false;
    }

    get canDenoise(){
        return !!navigator.gpu && this.render.samples > 0 && !this.moving
            && !this.resetPending && !this.gl.isContextLost();
    }

    // Freeze the light at the click. Give the guides the whole frame
    // budget, starting with the batch size we know this scene can handle.
    denoise(highQuality = false){
        if(!this.canDenoise || this.denoiser.busy) return;
        this.paused = true;
        this.batch.reset(this.batch.size);
        this.denoiser.request(highQuality);
    }

    // The camera can borrow a preview without changing the selected view.
    newFrame(maxSamples = Infinity){
        if(!this.skyReady || this.gl.isContextLost()) return;
        const time = this.handleInput();
        if(this.paused){
            if(this.denoiser.pending) this.prepareDenoise(time);
            else this.batch.reset();
            return this.show(this.selectedView);
        }
        if(this.pendingSize) this.resize(this.pendingSize);
        if(this.resetPending) this.reset();

        const navigating = this.moving && this.selectedView === View.RENDER;
        const view = navigating ? this.motionView : this.selectedView;
        const guide = this.guides.get(view);

        // Finish a raw checkpoint before doing any optional work.
        let saved = false;
        if(view === View.RENDER || (guide && !this.moving)){
            saved = this.advanceRender(time, maxSamples);
        } else {
            this.batch.reset();
            if(!guide) this.preview.sample(view);
        }
        if(guide) this.updateGuides();
        if(!saved || guide || this.preferDenoised) this.show(view);
    }

    nextCheckpoint(n){
        const save = this.saveEvery > 0 ? n + this.saveEvery - n % this.saveEvery : Infinity;
        const stop = this.stopAt > n ? this.stopAt : Infinity;
        return Math.min(save, stop);
    }

    // Stop the batch exactly at the next checkpoint.
    advanceRender({now, frameMs}, maxSamples){
        const checkpoint = this.nextCheckpoint(this.render.samples);
        const batch = this.batch.next(now, frameMs, this.rendering);
        const count = Math.min(batch, maxSamples, checkpoint - this.render.samples);
        this.render.sample(View.RENDER, count);

        const saving = this.render.samples === checkpoint;
        this.batch.record(now, count, saving);
        if(saving){
            // toBlob captures this draw. show() can restore another view before paint.
            if(this.render.samples === this.stopAt) this.paused = true;
            this.display.show(this.render);
            if(this.gl.getError() !== this.gl.NO_ERROR) throw Error('Could not draw the checkpoint');
            this.saveImage();
        }
        return saving;
    }

    async prepareDenoise({now, frameMs}){
        const remaining = this.guides.target - this.guides.samples;
        if(remaining > 0){
            // With the camera locked we can use the full frame budget.
            const batch = this.batch.next(now, frameMs, true);
            const count = Math.min(remaining, batch);
            this.updateGuides(count);
            this.batch.record(now, count, false);
            if(this.guides.samples < this.guides.target) return;
        }

        this.batch.reset();
        const result = await this.denoiser.start(this.render, this.guides);
        if(result) this.preferDenoised = true;
    }

    updateGuides(count = 1){
        try {
            if(this.guides.samples < this.guides.target) this.guides.sample(count);
        } catch(error){
            this.denoiser.cancel();
            this.guides.release();
            if(this.guides.get(this.selectedView)) this.selectedView = View.RENDER;
            showError('Guides unavailable', error.message);
        }
    }

    // While paused we can only switch to images already sampled.
    show(view){
        let source;
        if(view === View.RENDER) source = this.render;
        else if(view === this.preview.view) source = this.preview;
        else source = this.guides.get(view);

        if(!source?.samples) source = this.display.source;
        if(!source?.samples) source = this.render;
        const filtered = source === this.render && this.preferDenoised;
        if(source.samples) this.display.show(source, filtered ? this.denoiser.result : null);
    }

    reset(){
        if(this.paused){
            this.denoiser.cancel();
            this.resetPending = true;
            return;
        }
        this.resetPending = false;
        this.render.reset();
        this.preview.reset();
        this.guides.reset();
        this.denoiser.reset();
        this.preferDenoised = false;
        this.batch.reset();
    }

    //download the canvas as <label>.png (default: <scene>_<spp>spp_<W>x<H>.png).
    //returns a promise of the PNG
    saveImage(label){
        const scene = sceneName();
        const {source, samples, denoised} = this.display;
        if(!source?.samples || this.gl.isContextLost()) return Promise.resolve(null);
        const view = source.view;
        const suffix = view === View.RENDER
            ? (denoised ? '_denoised' : '')
            : '_' + view.label.replaceAll(' ', '_');
        const name  = label || `${scene ? scene + '_' : ''}${samples}spp_${this.canvas.width}x${this.canvas.height}${suffix}`;

        return new Promise((resolve) => {
            this.canvas.toBlob((blob) => {
                if(!blob){ console.error(`saveImage: could not encode ${name}.png`); resolve(null); return; }
                downloadBlob(blob, name + '.png');
                resolve(blob);
            }, 'image/png');
        });
    }


    matchesFilm({x, y}){
        return x === this.tracer.res.x && y === this.tracer.res.y;
    }

    // Presets specify the long edge. Custom sizes specify one axis.
    renderSize(resolution, pixels){
        const {x, y} = this.tracer.res;
        if(resolution === 'live') return {x, y};
        // Use the chosen aspect before rounding to screen pixels.
        const aspect = this.aspect ?? x/y;
        if(typeof resolution === 'number'){
            pixels = resolution;
            resolution = aspect >= 1 ? 'width' : 'height';
        }
        const width = resolution === 'width' ? pixels : pixels * aspect;
        const height = resolution === 'height' ? pixels : pixels / aspect;
        if(Math.round(width) < x || Math.round(height) < y) return {x, y, minimum: true};
        const scale = Math.min(1, this.maxTextureSize / Math.max(width, height));
        return {
            x: Math.max(1, Math.round(width * scale)),
            y: Math.max(1, Math.round(height * scale)),
            clamped: scale < 1,
        };
    }

    startRender(res = this.tracer.res){
        if(this.rendering || this.denoiser.busy || this.resetPending || this.pendingSize) return;
        this.controls.releaseAll();
        this.paused = false;
        this.moving = false;
        this.selectedView = View.RENDER;
        this.preferDenoised = false;
        this.rendering = true;
        this.batch.reset(this.matchesFilm(res) ? this.batch.size : 1);
        try {
            this.applySize(res);
        } catch(error){
            this.returnToLive();
            showError('Render could not start', error.message);
        }
    }

    returnToLive(){
        if(!this.rendering || this.denoiser.busy) return;
        this.controls.releaseAll();
        this.rendering = false;
        this.paused = false;
        this.preferDenoised = false;
        this.batch.reset();
        this.resize(fitAspect(this.aspect));
    }

    // The canvas and film share one resolution. Only CSS scales the preview.
    applySize(res){
        if(this.canvas.width !== res.x || this.canvas.height !== res.y){
            this._setCanvasSize(res);
            this.display.setSize(res);
        } else {
            this.fitCanvas();
        }
        if(this.matchesFilm(res)) return;
        this.render.release();
        this.preview.release();
        this.guides.release();
        this.reset();
        this.tracer.resize(res);
    }

    // A paused image keeps its original pixels and save dimensions.
    resize(res){
        if(this.rendering) return;
        this.pendingSize = this.paused && !this.matchesFilm(res) ? res : null;
        if(!this.paused) this.applySize(res);
    }

    setAspect(aspect){
        if(this.rendering) return;
        this.aspect = aspect;
        this.fitToWindow();
    }

    fitToWindow(){
        if(this.rendering) return this.fitCanvas();
        this.resize(fitAspect(this.aspect));
    }

    setMotionView(view){
        this.motionView = view;
        if(!view) this.moving = false;
        const value = view === View.OPTICAL_PREVIEW ? 'optics' : view ? '1' : '0';
        try { localStorage.setItem(PREVIEW_STORE, value); }
        catch { /* storage unavailable */ }
    }

    noteMotion(){
        this.lastMotion = performance.now();
        if(this.motionView && !this.rendering){
            this.moving = true;
        }
    }

    //back to path tracing once the camera has been still for a moment
    _settleMotion(now){
        if(now - this.lastMotion > MOTION_SETTLE_MS) this.moving = false;
    }
}

export default PathTracer;
