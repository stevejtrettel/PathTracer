//-------------------------------------------------
// OIDN  (Open Image Denoise, run on WebGPU by oidn-web)
//-------------------------------------------------
// The network side of the denoiser; Denoise.js is the engine side. The tracer is
// WebGL2 and oidn-web is WebGPU, and a browser cannot share a texture between
// the two, so the images cross on the CPU:
//
//   GL float targets --readPixels--> Float32Array --writeBuffer--> GPUBuffer
//     --oidn-web--> its output GPUBuffer --copy + mapAsync--> Float32Array
//
// and Denoise.js uploads the result into a GL texture of its own. Every array
// is RGBA float, four per pixel, with rows in GL order (bottom row first). Nothing
// is ever flipped: the network does not care which way up the picture is, and
// the result goes back into GL the same way the inputs came out.
//
// oidn-web's GPU path feeds its inputs to the network as they are, so they must
// arrive in the network's terms:
//   color   linear HDR. The GPU path has no auto-exposure (its input scale is
//           fixed at 1), so run() scales a copy by OIDN's own auto-exposure on
//           the way in and undoes it on the way out.
//   albedo  in [0,1]            (the tracer's guide modes clamp it)
//   normal  mapped to [0,1]     (0.5 + 0.5 n; the sky is the zero normal, 0.5)
//
// Loaded on first use: oidn-web itself, then one model file per model picked.


//the models, all "HDR with albedo + normal guides". The clean-guide ones expect
//guides with no noise left in them; ours are averaged over many camera samples,
//which is nearly clean except through depth of field and sub-pixel detail.
//(label: in the status line; short: on its button)
const MODELS = {
    standard:    { label: 'Standard',           short: 'Standard', file: 'rt_hdr_alb_nrm.tza' },         //1.8 MB
    small:       { label: 'Small (fast)',       short: 'Small',    file: 'rt_hdr_alb_nrm_small.tza' },   //0.6 MB
    clean:       { label: 'Clean Guides',       short: 'Clean',    file: 'rt_hdr_calb_cnrm.tza' },       //1.8 MB
    cleanLarge:  { label: 'Clean Guides Large', short: 'Large',    file: 'rt_hdr_calb_cnrm_large.tza' }, //7.7 MB
};
const MODEL_DIR = '/assets/oidn/';


//OIDN's auto-exposure (oidn-web's avgLogLum, from OIDN's cpu_autoexposure):
//the scale that brings the image's log-average luminance to 0.18
function autoExposure(px){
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

    constructor(){
        this.device  = null;      //one GPUDevice, shared by every model
        this.adapterInfo = null;
        this.unets   = {};        //model name -> promise of a UNet (loaded once)
        this.buffers = null;      //{bytes, color, albedo, normal, staging}, reused while the size holds
        this.current = null;      //the latest run's {cancelled, abort}, for cancel()
        this.lastRun = Promise.resolve();   //settles once the latest run is over (see run)
    }

    //end the latest run: it resolves to null
    cancel(){
        if(!this.current) return;
        this.current.cancelled = true;
        this.current.abort?.();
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
        //forget it and every model on it, so the next run starts over
        this.device.lost.then((info) => {
            console.warn(`denoiser: WebGPU device lost (${info.message})`);
            this.device = null; this.unets = {}; this.buffers = null;
        });
        return this.device;
    }

    //a model's network, loading oidn-web and the weights the first time
    _unet(model){
        if(!MODELS[model]) throw new Error(`denoiser: no model '${model}'`);
        this.unets[model] ??= (async () => {
            let device = await this._device();
            let {initUNetFromURL} = await import('oidn-web');
            //Tiles: oidn-web by default shrinks them toward ~16 ms of GPU work each,
            //which suits denoising beside a live render; ours holds the render, so
            //fewer, bigger tiles are simply faster (every tile adds an overlapping
            //border). Up to 2560 px an image goes through whole; past that, a few
            //large tiles — a whole 4K image ran erratically (short of GPU memory).
            //Measured on an M2 (Standard): 1080p 2.8 → 1.3 s, 1600p 5.2 → 2.4 s,
            //4K ~10 → 5.7 s.
            return initUNetFromURL(MODEL_DIR + MODELS[model].file,
                {device, adapterInfo: this.adapterInfo},
                {aux: true, hdr: true, precision: 'auto', dynamicTile: false, maxTileSize: 2560});
        })();
        //a failed load is not cached: the next press tries again
        this.unets[model].catch(() => { delete this.unets[model]; });
        return this.unets[model];
    }

    //the three input buffers and the read-back buffer, remade when the size changes.
    //Inputs are STORAGE (oidn-web reads them), COPY_DST (we write them) and COPY_SRC
    //(its first tile seeds the output with the raw colour by copying the input).
    _buffersFor(bytes){
        if(this.buffers && this.buffers.bytes === bytes) return this.buffers;
        if(this.buffers){ for(let k of ['color', 'albedo', 'normal', 'staging']) this.buffers[k].destroy(); }
        let d = this.device;
        let input = () => d.createBuffer({size: bytes,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC});
        this.buffers = {
            bytes,
            color: input(), albedo: input(), normal: input(),
            staging: d.createBuffer({size: bytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST}),
        };
        return this.buffers;
    }

    //denoise one image. color/albedo/normal: Float32Array, RGBA, width*height*4
    //(none of them is changed). Resolves to the denoised colour in the same
    //layout and units as `color`, or to null if cancel() ended it.
    //onProgress(done, total) reports tiles as they finish.
    //Runs never overlap: they share the buffers, and a cancelled run can still
    //be finishing its last tile when the next one is asked for — so each run
    //starts only once the one before it is over.
    run(opts){
        let job = {cancelled: false, abort: null};
        this.current = job;
        let result = this.lastRun.then(() => job.cancelled ? null : this._run(opts, job));
        this.lastRun = result.then(() => {}, () => {});   //over, however it ended
        return result.finally(() => { if(this.current === job) this.current = null; });
    }

    async _run({color, albedo, normal, width, height, model = 'standard', onProgress}, job){
        let unet   = await this._unet(model);
        if(job.cancelled) return null;
        let device = this.device;
        let bytes  = width * height * 16;
        let buf    = this._buffersFor(bytes);

        let scale = autoExposure(color);
        let scaled = new Float32Array(color.length);
        for(let i = 0; i < color.length; i += 4){
            scaled[i] = color[i] * scale; scaled[i + 1] = color[i + 1] * scale; scaled[i + 2] = color[i + 2] * scale;
            scaled[i + 3] = color[i + 3];
        }
        device.queue.writeBuffer(buf.color,  0, scaled);
        device.queue.writeBuffer(buf.albedo, 0, albedo);
        device.queue.writeBuffer(buf.normal, 0, normal);

        //the output buffer is oidn-web's own, reused by its next run: copy it out
        //to ours straight away
        let out = await new Promise((resolve, reject) => {
            let abort = unet.tileExecute({
                color:  {data: buf.color,  width, height},
                albedo: {data: buf.albedo, width, height},
                normal: {data: buf.normal, width, height},
                progress: (_out, _tileData, _tile, i, n) => onProgress?.(i + 1, n),
                done:  (o) => resolve(o.data),
                error: reject,
            });
            job.abort = () => { abort(); resolve(null); };
        });
        if(!out || job.cancelled) return null;

        let enc = device.createCommandEncoder();
        enc.copyBufferToBuffer(out, 0, buf.staging, 0, bytes);
        device.queue.submit([enc.finish()]);
        await buf.staging.mapAsync(GPUMapMode.READ, 0, bytes);
        let result = new Float32Array(buf.staging.getMappedRange(0, bytes).slice(0));
        buf.staging.unmap();

        for(let i = 0; i < result.length; i += 4){
            result[i] /= scale; result[i + 1] /= scale; result[i + 2] /= scale;
        }
        return result;
    }
}


export default OIDN;
