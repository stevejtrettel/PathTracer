//-------------------------------------------------
// DENOISE  (the engine side of the denoiser)
//-------------------------------------------------
// Denoised versions of the PAUSED picture: made on request, kept, and drawn in
// place of the average. The network runs on WebGPU (OIDN.js); this file is the
// WebGL side of it:
//
//   the guide images — the tracer in a guide mode (debugPass.glsl), averaged
//     over guideSamples camera samples in a spare accumulator (normals, then
//     albedo), so the colour average is never touched. Made once per picture
//     and shared by every model; the accumulator is freed once they are read.
//   the results — one half-float GL texture per model, kept while the picture
//     stands, so switching between Raw and the models is instant.
//   `wanted` — what was picked last ('raw' or a model name), and `showing` —
//     what the display draws. They differ only while `wanted` is being made;
//     everything settles toward `wanted` (see _settle).
//
// Making one pauses the render: a denoised image is of one moment. Anything that
// changes the picture drops the guides and the results — a restart (restart())
// or resuming so new samples arrive (release()). While it holds, the traced size
// cannot change either (PathTracer._applyScale defers a resize), so every image
// here has the accumulation's size.
//
// Auto Denoise (auto, autoAt) pauses the render once, at autoAt samples, and
// denoises with the model last picked; Resume then carries on as usual.

import ComputeShader from "../ComputeShader.js";
import OIDN from "./OIDN.js";


//the tracer's guide modes (debugPass.glsl): normals, and albedo with the sky
//black / white / its own colour
const GUIDE_NORMAL = 10;
const GUIDE_ALBEDO = {black: 11, white: 12, sky: 13};


class Denoise {

    static get supported(){ return OIDN.supported; }
    static get models(){ return OIDN.models; }

    //accShader: the accumulate pass's shader data (for the guide accumulator)
    constructor(pathtracer, accShader){
        this.pathtracer = pathtracer;
        this.accShader = accShader;
        this.net = null;            //OIDN, made on first use
        this.guideAcc = null;       //spare accumulator, only while guides are being made

        //settings (the guide ones change through setGuideSamples / setGuideSky)
        this.guideSamples = 64;     //camera samples averaged into each guide image
        this.guideSky = 'sky';      //the sky's albedo: black | white | sky
        this.model = 'standard';    //the model last picked: V and Auto Denoise use it
        this.auto = false;          //Auto Denoise: pause and denoise at autoAt samples
        this.autoAt = 1000;

        //the picture's state (see _dropPicture)
        this.wanted = 'raw';
        this.showing = 'raw';
        this.color = null;          //the paused average, read once per picture
        this.guides = null;         //{normal, albedo}
        this.results = {};          //model -> {tex, secs}
        this.job = null;            //the one being made: {model, phase, k, status}
        this.error = '';
        this.autoFiredAt = null;    //the autoAt already used on this view
    }

    //making something (holds the render, like a pause)
    get busy(){ return this.job !== null; }

    //---- what the display draws ------------------------------------------------

    //show 'raw' or a model — making the model first if this picture has none yet
    show(name){
        if(name !== 'raw' && (!OIDN.models[name] || this.pathtracer.rendering)) return;
        this.wanted = name;
        if(name !== 'raw') this.model = name;
        this._settle();
    }

    //V: flip between Raw and the model last picked
    flip(){
        this.show(this.wanted === 'raw' ? this.model : 'raw');
    }

    //how a view's button should look: 'on' (drawn now), 'working' (picked, being
    //made), 'ready' (made, or Raw), or '' (not made yet)
    stateOf(name){
        if(this.showing === name) return 'on';
        if(this.wanted === name)  return 'working';
        return (name === 'raw' || this.results[name]) ? 'ready' : '';
    }

    //bring the screen in line with `wanted`: draw it if it exists, else make it
    //(one at a time: a pick made while another model is being made waits for it)
    _settle(){
        let w = this.wanted;
        if(w === 'raw' || this.results[w]){ this._draw(w); return; }
        if(!this.job) this._make(w);
    }

    _draw(name){
        this.showing = name;
        let r = this.results[name];
        this.pathtracer.display.updateUniforms({showDenoised: !!r, denoisedTex: r ? r.tex : null});
    }

    //---- the guide settings --------------------------------------------------------
    //the guides, and every result made with them, are dropped when one changes

    setGuideSamples(n){
        this.guideSamples = n;
        this._dropGuides();
    }

    setGuideSky(sky){
        this.guideSky = sky;
        this._dropGuides();
    }

    //---- picture lifetime (PathTracer's hooks) -----------------------------------

    //the view changed (PathTracer.reset): drop everything, and Auto Denoise may
    //fire again on the new view
    restart(){
        this._dropPicture();
        this.autoFiredAt = null;
    }

    //the render is tracing again, so the paused picture is gone. Runs every live
    //frame: a no-op unless there is something to drop.
    release(){
        if(this.color || this.job || this.error || this.showing !== 'raw') this._dropPicture();
    }

    _dropPicture(){
        this._dropGuides();
        this.color = null;
        this.error = '';
    }

    _dropGuides(){
        if(this.job){ this.net?.cancel(); this.job = null; }
        this._freeGuideAcc();
        this.wanted = 'raw';
        this._draw('raw');
        for(let r of Object.values(this.results)) this.pathtracer.gl.deleteTexture(r.tex);
        this.results = {};
        this.guides = null;
    }

    _freeGuideAcc(){
        this.guideAcc?.dispose();
        this.guideAcc = null;
    }

    //---- making a result ---------------------------------------------------------

    _make(model){
        let pathtracer = this.pathtracer;
        if(pathtracer.frameCount < 1){ this.wanted = 'raw'; return; }
        if(!OIDN.supported){
            this.error = 'denoising needs WebGPU, which this browser lacks';
            this.wanted = 'raw';
            return;
        }
        this.error = '';
        if(!pathtracer.holding) pathtracer.paused = true;
        this.net ??= new OIDN();
        this.color ??= pathtracer.accumulate.read();
        this.job = {model, phase: this.guides ? 'network' : 'normal', k: 0, status: ''};
        if(this.job.phase === 'network') this._runNetwork(this.job);
    }

    //called every animation frame while the render holds (PathTracer.newFrame):
    //one guide sample, and on to the next phase when the current guide image has
    //all its samples
    step(){
        let job = this.job;
        if(!job || job.phase === 'network') return;
        let pathtracer = this.pathtracer, tracer = pathtracer.tracer;
        let w = pathtracer.accumulate.b.w, h = pathtracer.accumulate.b.h;   //the traced size (Scale can make it smaller than the canvas)
        if(!this.guideAcc) this.guideAcc = new ComputeShader(this.accShader, pathtracer.gl, {x: w, y: h}, 2);
        else if(this.guideAcc.b.w !== w || this.guideAcc.b.h !== h) this.guideAcc.setSize({x: w, y: h});

        //the tracer, briefly in a guide mode. Its frame number seeds the camera's
        //jitter and lens samples: 1..guideSamples are the colour's own first ones.
        let u = tracer.material.uniforms;
        let frame = u.frameNumber.value, mode = u.uDebugMode ? u.uDebugMode.value : 0;
        job.k++;
        tracer.updateUniforms({
            frameNumber: job.k,
            uDebugMode:  job.phase === 'normal' ? GUIDE_NORMAL : GUIDE_ALBEDO[this.guideSky] ?? GUIDE_ALBEDO.sky,
        });
        tracer.render();
        tracer.updateUniforms({frameNumber: frame, uDebugMode: mode});

        let g = this.guideAcc;
        g.updateUniforms({frameNumber: job.k, newTex: tracer.getData()});
        g.render();
        g.updateUniforms({accTex: g.getData()});
        if(job.k < this.guideSamples) return;

        if(job.phase === 'normal'){
            job.normal = g.read();
            job.phase = 'albedo'; job.k = 0;
            return;
        }
        this.guides = {normal: job.normal, albedo: g.read()};
        this._freeGuideAcc();
        job.phase = 'network';
        this._runNetwork(job);
    }

    async _runNetwork(job){
        let pathtracer = this.pathtracer;
        let w = pathtracer.accumulate.b.w, h = pathtracer.accumulate.b.h;
        let start = performance.now();
        try {
            let out = await this.net.run({
                color: this.color, albedo: this.guides.albedo, normal: this.guides.normal,
                width: w, height: h, model: job.model,
                onProgress: (i, n) => { job.status = ` · tile ${i}/${n}`; },
            });
            if(this.job !== job) return;   //cancelled: the picture changed underneath it
            if(!out) throw new Error('the network run was cancelled');
            this.results[job.model] = {tex: this._texture(out, w, h), secs: (performance.now() - start) / 1000};
        } catch(err){
            if(this.job !== job) return;
            console.error(err);
            this.error = `denoise failed: ${err.message ?? err}`;
            this.wanted = 'raw';
        }
        this.job = null;
        this._settle();   //shows it, or makes the next pick, or stays on what was picked since
    }

    //a result as a half-float texture: half the memory of full float, and plenty
    //for display. Half float tops out at 65504, so values are clamped to it first
    //(a hotter one would be stored as infinity).
    _texture(px, w, h){
        for(let i = 0; i < px.length; i++) if(px[i] > 65504) px[i] = 65504;
        let gl = this.pathtracer.gl;
        let tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, px);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return tex;
    }

    //---- Auto Denoise --------------------------------------------------------------

    //called after each traced frame (PathTracer.newFrame): pause and denoise once
    //the average reaches autoAt
    afterFrame(){
        let pathtracer = this.pathtracer;
        if(!this.auto || !(this.autoAt > 0) || this.autoFiredAt === this.autoAt) return;
        if(pathtracer.frameCount < this.autoAt || pathtracer.rendering) return;
        this.autoFiredAt = this.autoAt;
        pathtracer.paused = true;
        this.show(this.model);
    }

    //---- the panel's status line ---------------------------------------------------

    get status(){
        let label = (m) => OIDN.models[m].label;
        let job = this.job;
        if(job){
            return job.phase === 'network'
                ? `denoising · ${label(job.model)}${job.status}`
                : `guide images · ${job.k + (job.phase === 'albedo' ? this.guideSamples : 0)}/${2 * this.guideSamples}`;
        }
        if(this.error) return this.error;
        let spp = Math.floor(this.pathtracer.frameCount);
        if(this.showing !== 'raw'){
            return `${label(this.showing)} · ${spp} spp · ${this.results[this.showing].secs.toFixed(1)} s`;
        }
        if(Object.keys(this.results).length) return `raw · ${spp} spp · V flips to ${label(this.model)}`;
        return 'pick a model to denoise';
    }
}


export default Denoise;
