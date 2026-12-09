import ComputeShader from "./ComputeShader.js";
import KeyControls from "./KeyControls.js";
import OrbitControls from "./OrbitControls.js";
import {fitAspect} from "./gui/widgets.js";
import {makeSkyTexture} from "./sky.js";
import BigRender from "./BigRender.js";


//while the camera is moving the live view traces at (at most) this fraction of
//the canvas, and returns to its chosen scale this long after the last move
const MOTION_SCALE    = 0.25;
const MOTION_SETTLE_MS = 250;


//class to run the path tracer from
class PathTracer{
    constructor(shaders, settings, res={x:window.innerWidth,y:window.innerHeight}) {

        this.settings = settings;

        //set up for autosave (live view)
        this.autoSave = false;
        this.autoSaveSPP = 100000;

        //live-view render scale (Render tab: Full/Half/Quarter). Lives here, not
        //in the UI, so that resize() — including the one that ends a big render —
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
        //The last image stays up; a big render is never held.
        this.paused = false;
        this.stopAt = 0;
        //a size change that arrived during a hold, waiting for it to end (see _applyScale)
        this.scalePending = false;

        //wall-clock of the previous frame, for frame-rate-independent flying
        this.lastFrameTime = performance.now();

        //true while a big render (BigRender.js) is in progress: locks the inputs
        //that would restart it (camera keys, mouse, the panel's knobs)
        this.rendering = false;

        //raw WebGL2 canvas + context. preserveDrawingBuffer keeps toDataURL
        //working for saveImage; float render targets need EXT_color_buffer_float.
        this.canvas = document.createElement('canvas');
        //(no antialias / depth: every pass is one full-screen triangle, so
        //they would change no pixel and only cost memory)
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
        //each is the size of the image in floats, which adds up in a big render)
        this.tracer = new ComputeShader(shaders.tracer, this.gl, res, 1);
        this.accumulate = new ComputeShader(shaders.accumulate, this.gl, res, 2);
        this.display = new ComputeShader(shaders.display, this.gl, res, 0);
        //display-time knobs (exposure): their starting values
        for(let [name, u] of Object.entries(shaders.tracer.displayUniforms ?? {})){
            this.display.updateUniforms({[name]: u.value});
        }

        //the sky texture (sky.js). when an image has loaded, start over
        this.tracer.updateUniforms({sky: makeSkyTexture(this.gl, shaders.tracer.sky, ({linear}) => {
            if(linear) this.tracer.updateUniforms({skyLinear: true});
            this.reset();
        })});

        //rendering one image larger than the window (BigRender.js)
        this.bigRender = new BigRender(this);

        //mouse orbit (adapted from the PathTracerGLSL repo): drag orbits the
        //look-point, pinch dollies. Writes the same position/facing the keyboard
        //uses, so the two compose. Suspended during a big render (the lock).
        //the shader shifts every camera by the legacy CAMERA_OFFSET
        //(glsl/tracer/rays/camera.glsl); subtract it here so the orbit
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
        if(this.rendering) return false;
        return this.paused || (this.stopAt > 0 && this.frameCount >= this.stopAt);
    }


    newFrame(){

        this.handleInput();

        //on hold: nothing new to trace, but redraw the last average (so display-
        //time knobs like exposure still apply)
        if(this.holding){
            this.display.renderToScreen();
            return;
        }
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

        //display it
         this.display.renderToScreen();

         //if autosave is enabled: save when asked
        if(this.autoSave){
            if(this.frameCount % this.autoSaveSPP == 0){
                this.saveImage();
            }
        }

        //a big render checks whether it has finished
        this.bigRender.frame();
    }

    reset(){
        this.tracer.updateUniforms({frameNumber:0});
        this.accumulate.updateUniforms({frameNumber:0});
    }


    //download the canvas as <label>.png (default: spp + timestamp). Returns a
    //promise of the PNG blob. toBlob snapshots the canvas now and encodes off the
    //main thread — unlike toDataURL, which blocks and builds a huge string for
    //a big render.
    saveImage(label){

        let name = label;
        if(!name){
            const date = new Date();
            let day = date.getDate();
            let month = date.getMonth() + 1;
            let hour = String(date.getHours()).padStart(2, '0');
            let minute = String(date.getMinutes()).padStart(2, '0');
            name = `${this.frameCount}spp pathtrace ${month}-${day}-${hour}${minute}`;
        }

        return new Promise((resolve) => {
            this.canvas.toBlob((blob) => {
                if(!blob){ console.error(`saveImage: could not encode ${name}.png`); resolve(null); return; }
                downloadBlob(blob, name + '.png');
                resolve(blob);
            }, 'image/png');
        });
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
    //the camera moves — and the display stretches it up; a big render never does.
    _applyScale(){
        //ON HOLD (paused, or stopped at N) the finished average is what is on
        //screen, and resizing the targets clears it: a paused view went black on
        //a window resize or a Scale/Aspect change. So leave them alone — the
        //display stretches the old average over the new canvas — and let newFrame
        //apply the size when the hold ends. Never deferred during a big render
        //(rendering is set before its resize): it must trace at its own size.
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
    //end of a big render). Not during a big render: it has its own size.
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


//trigger a browser download of a blob
function downloadBlob(blob, filename){
    let url = URL.createObjectURL(blob);
    let link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
    //revoking straight away can cancel the download in some browsers
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}


export default PathTracer;
