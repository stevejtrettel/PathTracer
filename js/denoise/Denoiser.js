import FloatImage from '../FloatImage.js';

// Only one job can own the WebGPU workspace. Keep the last successful
// result available until a new one is ready, or the scene changes.
export default class Denoiser {
    pending = null;
    job = null;
    result = null;
    error = '';

    get busy(){ return !!(this.pending || this.job); }

    request(highQuality = false){
        if(this.busy) return;
        this.error = '';
        this.pending = {highQuality};
    }

    async start(render, guides){
        const {highQuality} = this.pending;
        this.pending = null;
        const controller = new AbortController();
        const {signal} = controller;
        const job = this.job = {controller, status: 'Loading…'};
        const status = (label, fraction) => {
            job.status = fraction === undefined ? label + '…' : label + ' ' + Math.round(fraction * 100) + '%';
        };
        try {
            const {snapshot, denoise} = await import('./denoise.js');
            signal.throwIfAborted();
            const inputs = snapshot(render, guides);
            job.samples = inputs.samples;
            const output = await denoise(inputs, highQuality, signal, status);
            signal.throwIfAborted();

            const {gl, res} = render.sampler;
            const image = this.result?.image ?? new FloatImage(gl, res);
            try {
                image.write(output);
            } catch(error){
                if(!this.result) image.dispose();
                throw error;
            }
            const {samples, guideSamples} = inputs;
            this.result = {image, samples, guideSamples, highQuality};
            return this.result;
        } catch(error){
            if(!signal.aborted) this.error = 'Denoise failed. ' + error.message;
        } finally {
            this.job = null;
        }
    }

    cancel(){
        this.pending = null;
        this.job?.controller.abort();
    }

    reset(){
        this.cancel();
        this.result?.image.dispose();
        this.result = null;
        this.error = '';
    }
}
