import SampleBatch from "./SampleBatch.js";
import ComputeShader from "./ComputeShader.js";
import Controls from "./Controls.js";
import {fitAspect, downloadBlob} from "./browser.js";
import {makeSkyTexture} from "./sky.js";
import {sceneName} from "./saveSettings.js";


//with "preview while moving" on, the view draws Lit Preview while the camera
//moves, and resumes path tracing this long after it stops
const MOTION_SETTLE_MS = 200;
const PREVIEW_STORE    = 'pt-preview-moving';

function loadPreviewPref(){
    try { return localStorage.getItem(PREVIEW_STORE) !== '0'; }
    catch { return true; }
}


//class to run the path tracer from
class PathTracer{
    constructor(shaders, camera, {aspect, target, sceneOptions}){

        this.camera = camera;
        this.aspect = aspect ?? null;
        this.sceneOptions = sceneOptions;
        const res = fitAspect(this.aspect);

        //checkpoints and stopping (applies to both live view and HD mode):
        //  saveEvery > 0   save a PNG every N samples and keep going
        //  stopAt    > 0   save once at N samples and pause (keeping the image)
        this.saveEvery = 0;
        this.stopAt    = 0;

        //how much of the canvas is traced (Render tab: Full/Half/Quarter)
        this.viewScale = 1;

        //preview while moving: draw Lit Preview while the camera moves, then
        //resume path tracing once it settles (remembered in localStorage)
        this.previewWhileMoving = loadPreviewPref();
        this.moving = false;
        this.lastMotion = 0;

        //paused holds the last image on screen (live or HD mode); scalePending
        //remembers a resize that arrived while paused
        this.paused = false;
        this.scalePending = false;

        //when the last frame was, so flying goes by seconds and not by frames
        this.lastFrameTime = performance.now();

        this.batch = new SampleBatch();

        //HD mode: {w, h, startTime} while rendering at a locked custom size,
        //or null in normal window view
        this.hd = null;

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
        this.size = res;
        this._setCanvasSize(res);

        //the three shaders, and how many buffers each needs: the tracer's
        //output is read by accumulate (1); accumulate reads its own last
        //frame (2); display draws to the screen (0)
        this.tracer = new ComputeShader(shaders.tracer, this.gl, res, 1);
        this.accumulate = new ComputeShader(shaders.accumulate, this.gl, res, 2);
        this.display = new ComputeShader(shaders.display, this.gl, res, 0);

        //the sky texture (sky.js). when an image has loaded, start over
        this.tracer.updateUniforms({sky: makeSkyTexture(this.gl, shaders.sky, () => this.reset())});

        //unified keyboard + mouse camera controls
        this.controls = new Controls(this.canvas, this.camera, {
            target,
            pick:    (x, y) => this.pickPoint(x, y),
            fov:     () => this.tracer.values.fov,
            locked:  () => this.rendering,
            onMove:  () => this.cameraMoved(),
            onFocus: null,   //wired by UI.js so Focus Distance slider stays in sync
        });
    }

    //set the canvas's size in pixels, and on screen to match
    _setCanvasSize(res){
        this.canvas.width  = res.x;
        this.canvas.height = res.y;
        this.canvas.style.width  = res.x + 'px';
        this.canvas.style.height = res.y + 'px';
    }

    //true while locked in HD mode
    get rendering(){ return this.hd !== null; }

    //samples so far
    get frameCount(){
        return this.tracer.values.frameNumber;
    }

    //The uniforms already point at the camera's position and facing.
    cameraMoved(){
        this.reset();
        this.noteMotion();
    }

    //read the 3D surface point under a canvas click from the tracer's alpha
    //channel (first-hit world distance, 0 for sky)
    pickPoint(clientX, clientY){
        let rect = this.canvas.getBoundingClientRect();
        if(rect.width <= 0 || rect.height <= 0) return {hit: false, dist: 0, planeDist: 0, point: null};
        let u    = (clientX - rect.left) / rect.width;
        let v    = 1 - (clientY - rect.top) / rect.height;
        let px   = this.tracer.readPixel(u, v);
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

    get samplesPerSec(){ return this.batch.rate; }

    //One pass through the tracer and accumulator per sample. The two
    //shaders count from 1: the seed and the averaging weight agree.
    renderSamples(count){
        for(let i = 0; i < count; i++){
            const n = this.frameCount + 1;
            this.tracer.values.frameNumber = n;
            this.accumulate.values.frameNumber = n;
            this.tracer.render();
            this.accumulate.updateUniforms({newTex: this.tracer.getData()});
            this.accumulate.render();
            this.accumulate.updateUniforms({accTex: this.accumulate.getData()});
        }
        this.display.updateUniforms({accTex: this.accumulate.getData()});
        this.display.renderToScreen();
    }

    //While moving, show one lit preview without adding it to the average.
    _preview(){
        this.tracer.values.uDebugMode = 1;
        this.tracer.render();
        this.tracer.values.uDebugMode = 0;
        this.display.updateUniforms({accTex: this.tracer.getData()});
        this.display.renderToScreen();
    }

    newFrame(maxSamples = Infinity){
        const {now, frameMs} = this.handleInput();
        if(this.paused){
            this.batch.reset();
            this.display.renderToScreen();   //exposure still works
            return;
        }
        if(this.scalePending){
            this._applyScale();
            this.reset();
        }

        const tracing = this.tracer.values.uDebugMode === 0;
        if(this.moving && tracing){
            this.batch.reset();
            this._preview();
            return;
        }

        //End the batch exactly at the next save or stop, whichever comes first.
        const n = this.frameCount;
        const nextSave = this.saveEvery > 0 ? n + this.saveEvery - n % this.saveEvery : Infinity;
        const stop = this.stopAt > n ? this.stopAt : Infinity;
        const batch = tracing ? this.batch.next(now, frameMs, this.rendering) : 1;
        const count = Math.min(batch, maxSamples, nextSave - n, stop - n);
        this.renderSamples(count);

        const saving = this.frameCount === nextSave || this.frameCount === stop;
        if(tracing) this.batch.record(now, count, saving);
        else this.batch.reset();

        if(saving) this.saveImage();
        if(this.frameCount === stop) this.paused = true;
    }

    reset(){
        this.tracer.updateUniforms({frameNumber:0});
        this.accumulate.updateUniforms({frameNumber:0});
        this.batch.reset();
    }


    //download the canvas as <label>.png (default: <scene>_<spp>spp_<W>x<H>.png).
    //returns a promise of the PNG
    saveImage(label){
        const scene = sceneName();
        const name  = label || `${scene ? scene + '_' : ''}${Math.floor(this.frameCount)}spp_${this.canvas.width}x${this.canvas.height}`;

        return new Promise((resolve) => {
            this.canvas.toBlob((blob) => {
                if(!blob){ console.error(`saveImage: could not encode ${name}.png`); resolve(null); return; }
                downloadBlob(blob, name + '.png');
                resolve(blob);
            }, 'image/png');
        });
    }


    //clamp a requested HD size to the GPU's max texture size, preserving aspect
    hdSize(w, h){
        w = Math.max(1, Math.round(w) || 1);
        h = Math.max(1, Math.round(h) || 1);
        let shrink = Math.min(1, this.maxTextureSize / Math.max(w, h));
        return {
            w: Math.max(1, Math.floor(w * shrink)),
            h: Math.max(1, Math.floor(h * shrink)),
            clamped: shrink < 1,
        };
    }

    //lock to a custom resolution and keep rendering until paused or exited
    startHD(w, h){
        if(this.hd) return;
        let s = this.hdSize(w, h);
        this.hd     = {w: s.w, h: s.h, startTime: performance.now()};
        this.paused = false;
        this.moving = false;
        this.resize({x: s.w, y: s.h});
    }

    //leave HD mode and return to fitting the window
    exitHD(){
        if(!this.hd) return;
        this.hd     = null;
        this.paused = false;
        this.resize(fitAspect(this.aspect));  //restore the view scale even at the same size
    }

    //live stats while in HD mode: samples done, rate, and ETA to stop/next save
    hdProgress(){
        if(!this.hd) return null;
        let done = Math.floor(this.frameCount);
        let secs = Math.max((performance.now() - this.hd.startTime) / 1000, 0.001);
        let rate = done > 0 ? done / secs : 0;
        let target = this.stopAt > 0
            ? Math.max(0, this.stopAt - done)
            : (this.saveEvery > 0 ? this.saveEvery - (done % this.saveEvery) : 0);
        let eta = (rate > 0 && target > 0) ? target / rate : null;
        return {w: this.hd.w, h: this.hd.h, done, rate, eta};
    }


    //res is the canvas size; the traced size follows from it (_applyScale)
    resize(res){
        this.size = res;
        this._setCanvasSize(res);
        this.display.setSize(res);
        this._applyScale();
        this.reset();
    }

    //size the tracer and accumulate buffers for the canvas. the view may trace
    //at a fraction of it (the Render tab's Scale) and the display stretches it
    //up. a big render always traces at full size.
    _applyScale(){
        //while paused, the finished image is what is on screen, and resizing the
        //buffers would clear it. so wait: newFrame resizes when resumed
        if(this.paused && !this.rendering){
            this.scalePending = true;
            return;
        }
        this.scalePending = false;
        let s = this.rendering ? 1 : this.viewScale;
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

    //fit the canvas to the window at the current aspect. not during a big
    //render, which has its own size. if nothing changes, the render keeps going
    fitToWindow(){
        if(this.rendering) return;
        let res = fitAspect(this.aspect);
        if(res.x === this.size.x && res.y === this.size.y) return;
        this.resize(res);
    }

    setPreviewWhileMoving(on){
        this.previewWhileMoving = on;
        if(!on) this.moving = false;
        try { localStorage.setItem(PREVIEW_STORE, on ? '1' : '0'); }
        catch { /* storage unavailable */ }
    }

    //the camera just moved: switch to Lit Preview until it settles
    noteMotion(){
        this.lastMotion = performance.now();
        if(this.previewWhileMoving && !this.rendering){
            this.moving = true;
        }
    }

    //back to path tracing once the camera has been still for a moment
    _settleMotion(now){
        if(this.moving && now - this.lastMotion > MOTION_SETTLE_MS){
            this.moving = false;
            this.reset();
        }
    }
}

export default PathTracer;
