import ComputeShader from "./ComputeShader.js";
import KeyControls from "./KeyControls.js";
import OrbitControls from "./OrbitControls.js";
import {fitAspect} from "./gui/widgets.js";
import {makeSkyTexture} from "./sky.js";
import BigRender from "./BigRender.js";


//with "preview while moving" on, the view traces at this fraction of its size
//while the camera moves, and goes back this long after it stops
const MOTION_SCALE    = 0.25;
const MOTION_SETTLE_MS = 250;


//class to run the path tracer from
class PathTracer{
    constructor(shaders, settings, res={x:window.innerWidth,y:window.innerHeight}) {

        this.settings = settings;

        //set up for autosave (live view)
        this.autoSave = false;
        this.autoSaveSPP = 100000;

        //how much of the canvas is traced (Render tab: Full/Half/Quarter)
        this.viewScale = 1;

        //the canvas's width/height (null = fill the window): the Render tab's Aspect
        this.aspect = settings.aspect ?? null;

        //preview while moving (see noteMotion / _settleMotion). off unless the
        //scene's settings turn it on; the Render tab has the toggle
        this.previewWhileMoving = settings.previewWhileMoving ?? false;
        this.moving = false;
        this.lastMotion = 0;

        //the view can be held: paused, or done at stopAt samples (0 = never).
        //the last image stays up
        this.paused = false;
        this.stopAt = 0;
        //a change of size that came during a hold, waiting for it to end
        this.scalePending = false;

        //when the last frame was, so flying goes by seconds and not by frames
        this.lastFrameTime = performance.now();

        //true while a big render (BigRender.js) is in progress: locks the inputs
        //that would restart it (camera keys, mouse, the panel's knobs)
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
        this.size = res;
        this._setCanvasSize(res);

        //the control system
        this.controls = new KeyControls(this.settings.location);

        //the three shaders, and how many buffers each needs: the tracer's
        //output is read by accumulate (1); accumulate reads its own last
        //frame (2); display draws to the screen (0)
        this.tracer = new ComputeShader(shaders.tracer, this.gl, res, 1);
        this.accumulate = new ComputeShader(shaders.accumulate, this.gl, res, 2);
        this.display = new ComputeShader(shaders.display, this.gl, res, 0);
        //the display shader's knobs (exposure) start at their saved values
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

        //mouse orbit: drag turns the camera about a point, pinch moves it in
        //and out. it moves the same position and facing the keyboard does.
        //the shader shifts every camera by CAMERA_OFFSET
        //(glsl/tracer/rays/camera.glsl), so the point is shifted back by it
        //here: the camera then turns about the scene's origin as you see it
        const CAMERA_OFFSET = [-2, 0, 6];
        const target = (this.settings.target ?? [0, 0, 0]).map((t, i) => t - CAMERA_OFFSET[i]);

        this.orbitEnabled = true;
        this.orbit = new OrbitControls(this.canvas, this.controls, {
            onChange: () => this.cameraMoved(),
            target:   target,
            enabled:  () => this.orbitEnabled && !this.rendering,
        });
    }

    //set the canvas's size in pixels, and on screen to match
    _setCanvasSize(res){
        this.canvas.width  = res.x;
        this.canvas.height = res.y;
        this.canvas.style.width  = res.x + 'px';
        this.canvas.style.height = res.y + 'px';
    }

    //samples so far
    get frameCount(){
        return this.tracer.material.uniforms.frameNumber.value;
    }

    //the camera moved (keys or mouse): tell the shader and start over
    cameraMoved(){
        this.tracer.updateUniforms({
            facing: this.controls.facing,
            location: this.controls.position,
        });
        this.reset();
        this.noteMotion();
    }

    //each frame: fly by the keys that are held, for the time since last frame
    handleInput(){
        let now = performance.now();
        //(capped, so one slow frame cannot fling the camera)
        let dt = Math.min((now - this.lastFrameTime) / 1000, 0.1);
        this.lastFrameTime = now;

        if(!this.rendering && this.controls.isPressed()){
            this.controls.update(dt);
            this.cameraMoved();
        }
        this._settleMotion(now);
    }

    //one more sample
    tick(){
        this.tracer.material.uniforms.frameNumber.value +=1.;
        this.accumulate.material.uniforms.frameNumber.value += 1.;
    }

    //is the view on hold (paused, or done at stopAt samples)? never during a big render
    get holding(){
        if(this.rendering) return false;
        return this.paused || (this.stopAt > 0 && this.frameCount >= this.stopAt);
    }


    newFrame(){

        this.handleInput();

        //on hold: nothing new to trace, but redraw, so exposure still works
        if(this.holding){
            this.display.renderToScreen();
            return;
        }
        //a hold just ended with a change of size waiting: apply it and start over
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


    //download the canvas as <label>.png (default: the sample count and the
    //time). returns a promise of the PNG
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


    //res is the canvas size; the traced size follows from it (_applyScale)
    resize(res){
        this.size = res;
        this._setCanvasSize(res);
        this.display.setSize(res);
        this._applyScale();
    }

    //size the tracer and accumulate buffers for the canvas. the view may trace
    //at a fraction of it (the Render tab's Scale, or MOTION_SCALE while the
    //camera moves) and the display stretches it up. a big render never does.
    _applyScale(){
        //on hold, the finished image is what is on screen, and resizing the
        //buffers would clear it. so wait: newFrame resizes when the hold ends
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

    //fit the canvas to the window at the current aspect. not during a big
    //render, which has its own size. if nothing changes, the render keeps going
    fitToWindow(){
        if(this.rendering) return;
        let res = fitAspect(this.aspect);
        if(res.x === this.size.x && res.y === this.size.y) return;
        this.resize(res);
        this.reset();
    }

    //the camera just moved: drop to the preview scale, if that is turned on
    noteMotion(){
        this.lastMotion = performance.now();
        if(this.previewWhileMoving && !this.moving && !this.rendering){
            this.moving = true;
            this._applyScale();
        }
    }

    //back to the chosen scale once the camera has been still for a moment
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
    //(letting go of the url at once can cancel the download)
    setTimeout(() => URL.revokeObjectURL(url), 60000);
}


export default PathTracer;
