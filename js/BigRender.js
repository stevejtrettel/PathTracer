//-------------------------------------------------
// BIG RENDER
//-------------------------------------------------
// render one image larger than the window, to a set number of samples, and
// save it: the canvas is resized to the output size, the controls are locked
// (pathtracer.rendering) so nothing restarts the render, and when the samples
// are done the image is saved and the view goes back to fitting the window.
//
// the whole image is held in memory at once (three float buffers its size),
// so about 4000 pixels on a side is comfortable. it can never be larger than
// the graphics card's biggest texture: size() clamps to that.

class BigRender{
    constructor(pathtracer){
        this.pt = pathtracer;
        this.job = null;      //{w, h, spp, startTime} while one is running
    }

    get active(){ return this.job !== null; }

    //the size a w x h request will really render at: whole numbers, and
    //shrunk (keeping its shape) if it is past the largest texture
    size(w, h){
        w = Math.max(1, Math.round(w) || 1);
        h = Math.max(1, Math.round(h) || 1);
        let max = this.pt.maxTextureSize;
        let shrink = Math.min(1, max / Math.max(w, h));
        return {
            w: Math.max(1, Math.floor(w * shrink)),
            h: Math.max(1, Math.floor(h * shrink)),
            clamped: shrink < 1,
        };
    }

    start(w, h, spp){
        if(this.pt.rendering) return;
        let s = this.size(w, h);
        this.job = {w: s.w, h: s.h, spp: Math.max(1, Math.round(spp) || 1), startTime: performance.now()};

        //(rendering is set before the resize: a big render always traces at
        //its full size, see PathTracer._applyScale)
        this.pt.rendering = true;
        this.pt.moving = false;
        this.pt.resize({x: s.w, y: s.h});
        this.pt.reset();
    }

    //called by the path tracer after each frame it draws
    frame(){
        if(!this.job) return;
        if(this.pt.frameCount >= this.job.spp){
            this.pt.saveImage(`hd_${this.job.spp}spp_${this.job.w}x${this.job.h}`);
            this.stop();
        }
    }

    //the end of a render, finished or cancelled: unlock, and fit the view
    //to the window again
    stop(){
        if(!this.job) return;
        this.job = null;
        this.pt.rendering = false;
        this.pt.fitToWindow();
    }

    //samples done and wanted, and the seconds left at the rate so far
    //(null until there is a rate to go by)
    progress(){
        if(!this.job) return null;
        let done  = Math.floor(this.pt.frameCount);
        let secs  = (performance.now() - this.job.startTime) / 1000;
        let eta   = done > 0 ? secs / done * (this.job.spp - done) : null;
        return {done, total: this.job.spp, eta};
    }
}


export default BigRender;
