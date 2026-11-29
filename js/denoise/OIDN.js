import {executeTiles} from './executeTiles.js';

//-------------------------------------------------
// OIDN  (Open Image Denoise, run on WebGPU by oidn-web)
//-------------------------------------------------
// The network side; Denoise.js owns the rendered snapshot and GL textures.
// WebGL float readback -> CPU tiles with OIDN's HDR transfer -> WebGPU native
// executor -> CPU float result -> a separate GL texture. Inputs and output are
// linear HDR RGBA, bottom row first; albedo and mapped normals are in [0,1].
// One image-wide input scale is used by every network tile. HD export supplies
// one fixed scale for every render window too. The public native executor gives
// us an awaited error path; its higher-level callback driver does not.
// All network resources are freed after each run; only device and weights stay.

//the models, all "HDR with albedo + normal guides". The clean-guide ones expect
//guides with no noise left in them. Finite sampling is not a guarantee of
//clean guides, especially at defocused edges and sub-pixel fractal detail.
//(label: in the status line; short: on its button)
const MODELS = {
    standard:    { label: 'Standard',           short: 'Standard', file: 'rt_hdr_alb_nrm.tza' },         //1.8 MB
    small:       { label: 'Small (fast)',       short: 'Small',    file: 'rt_hdr_alb_nrm_small.tza' },   //0.6 MB
    clean:       { label: 'Clean Guides',       short: 'Clean',    file: 'rt_hdr_calb_cnrm.tza' },       //1.8 MB
    cleanLarge:  { label: 'Clean Guides Large', short: 'Large',    file: 'rt_hdr_calb_cnrm_large.tza' }, //7.7 MB
};
export const MODEL_REVISION = 'a1cee632a1370aebf1fbb884e5b563bf36ab19da';
//(the model files are not in git: they come from the oidn-web repo's weights/)
const MODEL_DIR = '/assets/oidn/';

// Network scratch budget; full input/output images are accounted for separately.
// All models' receptive fields fit inside this 16-aligned border.
export const DENOISE_HALO = 112;
const MEMORY_MB = 768;

//OIDN's auto-exposure (oidn-web's avgLogLum, from OIDN's cpu_autoexposure):
//the scale that brings the image's log-average luminance to 0.18
export function autoExposure(px){
    let total = 0;
    for(let i = 0; i < px.length; i += 4){
        let lum = 0.212671 * px[i] + 0.71516 * px[i + 1] + 0.072169 * px[i + 2];
        total += Math.log2(Math.max(lum, 0) + 0.0001);
    }
    return 0.18 / Math.pow(2, total / (px.length / 4));
}



class OIDN {

    //WebGPU present at all (an adapter can still be refused: see _device)
    static get supported(){ return typeof navigator !== 'undefined' && !!navigator.gpu; }

    static get models(){ return MODELS; }

    async prepare(model = 'standard'){
        await this._weights(model);
        await this._device();
    }

    constructor(){
        this.device = null;         //one GPUDevice for every run
        this.adapterInfo = null;
        this.weights = {};          //model name -> promise of its file's bytes
        this.current = null;        //the latest run's {cancelled}, for cancel()
        this.lastRun = Promise.resolve();   //settles once the latest run is over (see run)
    }

    //the latest run resolves to null. It still finishes its GPU work (a tile
    //half-done can't be freed from under it), then frees everything as usual. Remaining tiles are skipped.
    cancel(){
        if(this.current) this.current.cancelled = true;
    }

    //the device, with the same limits oidn-web asks for itself (large storage
    //buffers: one full-size RGBA float image is 33 MB at 1080p) and fp16 if offered
    async _device(){
        if(this.device) return this.device;
        let adapter = await navigator.gpu.requestAdapter({powerPreference: 'high-performance'});
        if(!adapter) throw new Error('no WebGPU adapter is available');
        let features = ['shader-f16', 'timestamp-query', 'bgra8unorm-storage']
            .filter((f) => adapter.features.has(f));
        let l = adapter.limits;
        this.device = await adapter.requestDevice({
            requiredFeatures: features,
            requiredLimits: {
                maxComputeWorkgroupStorageSize:    l.maxComputeWorkgroupStorageSize,
                maxComputeWorkgroupsPerDimension:  l.maxComputeWorkgroupsPerDimension,
                maxStorageBufferBindingSize:       l.maxStorageBufferBindingSize,
                maxBufferSize:                     l.maxBufferSize,
                maxComputeWorkgroupSizeX:          l.maxComputeWorkgroupSizeX,
                maxComputeInvocationsPerWorkgroup: l.maxComputeInvocationsPerWorkgroup,
            },
        });
        this.adapterInfo = adapter.info;
        //a lost device (driver reset, tab backgrounded too long) is gone for good:
        //the next run asks for a new one
        const device = this.device;
        device.lost.then((info) => {
            console.warn(`denoiser: WebGPU device lost (${info.message})`);
            if(this.device === device) this.device = null;
        });
        return this.device;
    }

    //a model file's bytes, fetched the first time. A missing file is named
    //plainly: the files are not in git, and oidn-web would only report a failed
    //parse. (Vite answers a missing file with its index page, hence the type check.)
    _weights(model){
        if(!MODELS[model]) throw new Error(`denoiser: no model '${model}'`);
        let url = MODEL_DIR + MODELS[model].file;
        this.weights[model] ??= fetch(url, {signal: AbortSignal.timeout(60000)}).then((res) => {
            if(!res.ok || (res.headers.get('content-type') ?? '').includes('text/html')){
                throw new Error(`model file ${url} is missing (it is not in git: run npm run setup:oidn)`);
            }
            return res.arrayBuffer();
        });
        //a failed fetch is not kept: the next try fetches again
        this.weights[model].catch(() => { delete this.weights[model]; });
        return this.weights[model];
    }

    //denoise one image. color/albedo/normal: Float32Array, RGBA, width*height*4
    //(none of them is changed). Resolves to the denoised colour in the same
    //layout and units as `color`, or to null if cancel() ended it.
    //onProgress(done, total) reports tiles as they finish.
    //Runs never overlap: a cancelled run is still finishing its GPU work when the
    //next one is asked for, so each run starts once the one before it is over.
    run(opts){
        let job = {cancelled: false};
        this.current = job;
        let result = this.lastRun.then(() => job.cancelled ? null : this._run(opts, job));
        this.lastRun = result.then(() => {}, () => {});   //over, however it ended
        return result.finally(() => { if(this.current === job) this.current = null; });
    }

    async _run(opts, job){
        const {color, albedo, normal, width, height, model = 'standard'} = opts;
        if(!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
            [color, albedo, normal].some(p => !(p instanceof Float32Array) || p.length !== width * height * 4)){
            throw new Error('Denoiser inputs must be matching float RGBA images');
        }
        const weights = await this._weights(model);
        const device = await this._device();
        if(job.cancelled) return null;
        const scale = opts.inputScale ?? autoExposure(color);
        if(!Number.isFinite(scale) || scale <= 0) throw new Error('Invalid denoiser input scale');
        //Inputs and readback live only for a bounded tile. No full-image GPU
        //storage buffers: large prints do not depend on maxBufferSize.
        const perPixel = (model === 'cleanLarge' ? 1200 : 600) * (device.features.has('shader-f16') ? 1 : 2);
        const available = MEMORY_MB * 1024 ** 2;
        const storageEdge = Math.sqrt(Math.min(device.limits.maxBufferSize, device.limits.maxStorageBufferBindingSize) / 256);
        let tile = Math.max(128, Math.min(1024, Math.floor((Math.min(Math.sqrt(available / perPixel),storageEdge)-2*DENOISE_HALO)/16)*16));
        if(opts.maxTileSize) tile = Math.max(128, Math.min(tile, Math.floor(opts.maxTileSize / 16) * 16));
        for(;;){
            try { return await this._attempt({...opts, model, inputScale: scale}, job, weights, device, tile); }
            catch(err){
                if(err.name !== 'GPUOutOfMemoryError' || tile <= 128 || job.cancelled) throw err;
                tile = Math.max(128, Math.floor(tile / 32) * 16);
            }
        }
    }

    async _attempt({color, albedo, normal, width, height, inputScale, onProgress}, job, weights, device, tile){
        const {NativeUNetExecutor, parseTZA, detectUNetModelSpec, validateUNetModel} = await import('oidn-web');
        const tensors = parseTZA(weights), spec = detectUNetModelSpec(tensors);
        const model = validateUNetModel(tensors, spec);
        const halo = Math.ceil(spec.receptiveField / 2 / 16) * 16;
        let network, failure, result;
        device.pushErrorScope('out-of-memory');
        device.pushErrorScope('validation');
        try {
            network = new NativeUNetExecutor(device, model, {precision: 'auto', shapeCacheSize: 1});
            await network.prepare();
            result = await executeTiles(network,
                {device,color,albedo,normal,width,height,inputScale,edge:tile,halo}, job, onProgress);
        } catch(err){ failure = err; }
        finally {
            await device.queue.onSubmittedWorkDone().catch(() => {});
            network?.dispose();
        }
        const validation = await device.popErrorScope();
        const memory = await device.popErrorScope();
        if(memory) throw Object.assign(new Error(memory.message), {name: 'GPUOutOfMemoryError'});
        if(failure) throw failure;
        if(validation) throw new Error(validation.message);
        return job.cancelled ? null : result;
    }
}

export default OIDN;
