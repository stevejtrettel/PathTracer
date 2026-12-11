import ComputeShader from "./ComputeShader.js";
import Camera from "./Camera.js";
import Controls from "./Controls.js";
import {fitAspect, downloadBlob} from "./gui/widgets.js";
import {makeSkyTexture} from "./sky.js";
import {sceneName} from "./saveSettings.js";


//with "preview while moving" on, the view draws Lit Preview while the camera
//moves, and resumes path tracing this long after it stops
const MOTION_SETTLE_MS = 200;
const PREVIEW_STORE    = 'pt-preview-moving';

//adaptive batching: pack multiple samples into each animation frame while the
//GPU stays within budget, backing off immediately if a frame runs long
const LIVE_BUDGET_MS = 22;     // ~50-60 fps in normal window view
const HD_BUDGET_MS   = 150;    // ~6-10 UI updates/s in HD mode (max GPU fill)
const MAX_BATCH      = 32;     // cap samples per frame
const RAMP_FRAMES    = 3;      // consecutive under-budget frames before +1
const COOLDOWN_MS    = 2000;   // hold steady this long after backing off

function loadPreviewPref(){
    try { return localStorage.getItem(PREVIEW_STORE) !== '0'; }
    catch { return true; }
}


//class to run the path tracer from
class PathTracer{
    constructor(shaders, settings, res={x:window.innerWidth,y:window.innerHeight}) {

        this.settings = settings;

        //checkpoints and stopping (applies to both live view and HD mode):
        //  saveEvery > 0   save a PNG every N samples and keep going
        //  stopAt    > 0   save once at N samples and pause (keeping the image)
        this.saveEvery = 0;
        this.stopAt    = 0;

        //how much of the canvas is traced (Render tab: Full/Half/Quarter)
        this.viewScale = 1;

        //the canvas's width/height (null = fill the window): the Render tab's Aspect
        this.aspect = settings.aspect ?? null;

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

        //adaptive samples-per-frame and live throughput (samples / second)
        this.samplesPerFrame = 1;
        this._goodFrames     = 0;
        this._holdUntil      = 0;
        this._tracedPrev     = false;
        this.samplesPerSec   = 0;
        this._rateSamples    = 0;
        this._rateStart      = this.lastFrameTime;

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

        //the camera, the three shaders, and the sky
        this.camera = new Camera(this.settings.location);

        //the three shaders, and how many buffers each needs: the tracer's
        //output is read by accumulate (1); accumulate reads its own last
        //frame (2); display draws to the screen (0)
        this.tracer = new ComputeShader(shaders.tracer, this.gl, res, 1);
        this.accumulate = new ComputeShader(shaders.accumulate, this.gl, res, 2);
        this.display = new ComputeShader(shaders.display, this.gl, res, 0);
        //the display shader's knobs (exposure) start at their saved values
        this.display.updateUniforms(shaders.tracer.displayUniforms ?? {});

        //the sky texture (sky.js). when an image has loaded, start over
        this.tracer.updateUniforms({sky: makeSkyTexture(this.gl, shaders.tracer.sky, () => this.reset())});

        //unified keyboard + mouse camera controls
        this.controls = new Controls(this.canvas, this.camera, {
            target:  this.settings.target,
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

    //push the camera's current pose to the shader and restart accumulation
    syncCamera(){
        this.tracer.updateUniforms({
            facing:   this.camera.facing,
            location: this.camera.position,
        });
        this.reset();
    }

    //the camera moved (keys or mouse): update shader, reset, and engage preview
    cameraMoved(){
        this.syncCamera();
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

    //one more sample
    tick(){
        this.tracer.values.frameNumber += 1;
        this.accumulate.values.frameNumber += 1;
    }

    //trace and accumulate one sample into the ping-pong buffer
    _traceSample(){
        this.tick();
        this.tracer.render();
        this.accumulate.updateUniforms({newTex: this.tracer.getData()});
        this.accumulate.render();
        this.accumulate.updateUniforms({accTex: this.accumulate.getData()});
        this.display.updateUniforms({accTex: this.accumulate.getData()});
    }

    _resetBatch(){
        this.samplesPerFrame = 1;
        this._goodFrames     = 0;
        this._holdUntil      = 0;
        this._tracedPrev     = false;
    }

    _clearRate(now){
        this.samplesPerSec = 0;
        this._rateSamples  = 0;
        this._rateStart    = now;
    }

    //adjust samplesPerFrame from the actual duration of the previous traced frame
    _tuneBatch(now, frameMs){
        if(!this._tracedPrev) return;
        if(frameMs > 2000){ this._resetBatch(); return; }

        let budget = this.rendering ? HD_BUDGET_MS : LIVE_BUDGET_MS;
        if(frameMs > budget * 2){
            this.samplesPerFrame = Math.max(1, Math.floor(this.samplesPerFrame / 2));
            this._goodFrames = 0;
            this._holdUntil  = now + COOLDOWN_MS;
        } else if(frameMs > budget){
            this.samplesPerFrame = Math.max(1, this.samplesPerFrame - 1);
            this._goodFrames = 0;
            this._holdUntil  = now + COOLDOWN_MS;
        } else if(now >= this._holdUntil && this.samplesPerFrame < MAX_BATCH){
            if(++this._goodFrames >= RAMP_FRAMES){
                this.samplesPerFrame++;
                this._goodFrames = 0;
            }
        }
    }

    //rolling ~0.5 s average of samples traced per second
    _recordSamples(now, count){
        this._rateSamples += count;
        let elapsed = now - this._rateStart;
        if(elapsed >= 500){
            this.samplesPerSec = (this._rateSamples * 1000) / elapsed;
            this._rateSamples  = 0;
            this._rateStart    = now;
        } else if(this.samplesPerSec === 0 && elapsed > 100 && this._rateSamples > 0){
            this.samplesPerSec = (this._rateSamples * 1000) / elapsed;
        }
    }

    newFrame(){

        let {now, frameMs} = this.handleInput();

        //paused: nothing new to trace, but redraw, so exposure still works
        if(this.paused){
            this._tracedPrev = false;
            this._clearRate(now);
            this.display.renderToScreen();
            return;
        }
        //a hold just ended with a change of size waiting: apply it and start over
        if(this.scalePending){
            this._applyScale();
            this.reset();
        }

        //while the camera moves with preview on, draw one fast Lit Preview
        //frame straight to the screen (no bounce loop, no accumulation, no resize)
        if(this.moving && this.tracer.values.uDebugMode === 0){
            this._resetBatch();
            this._clearRate(now);
            this.tracer.values.uDebugMode = 1;
            this.tracer.render();
            this.tracer.values.uDebugMode = 0;
            this.display.updateUniforms({accTex: this.tracer.getData()});
            this.display.renderToScreen();
            return;
        }

        let isTracing = this.tracer.values.uDebugMode === 0;
        if(isTracing) this._tuneBatch(now, frameMs);

        let batch   = isTracing ? this.samplesPerFrame : 1;
        let traced  = 0;
        let hitSave = false;
        let hitStop = false;

        for(let i = 0; i < batch; i++){
            this._traceSample();
            traced++;

            //stop the batch right on a checkpoint so auto-save / stopAt land on the exact sample
            const n = this.frameCount;
            const atEvery = this.saveEvery > 0 && n % this.saveEvery === 0;
            const atStop  = this.stopAt > 0 && n === this.stopAt;
            if(atEvery || atStop){
                hitSave = true;
                hitStop = atStop;
                break;
            }
        }

        //display the accumulated buffer once for the whole batch
        this.display.renderToScreen();

        this._tracedPrev = isTracing && !hitSave && !hitStop;
        if(isTracing) this._recordSamples(now, traced);
        else          this._clearRate(now);

        if(hitSave) this.saveImage();
        if(hitStop) this.paused = true;
    }

    reset(){
        this.tracer.updateUniforms({frameNumber:0});
        this.accumulate.updateUniforms({frameNumber:0});
        this._resetBatch();
        this._clearRate(performance.now());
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
        this.reset();
        this.resize({x: s.w, y: s.h});
    }

    //leave HD mode and return to fitting the window
    exitHD(){
        if(!this.hd) return;
        this.hd     = null;
        this.paused = false;
        this.fitToWindow();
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
        this._resetBatch();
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
        this.reset();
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

    printLocation(){
        return this.camera.format();
    }



}


export default PathTracer;
