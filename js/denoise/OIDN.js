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
// Nothing heavy outlives a run. Each run builds the network from its model's
// bytes, makes its own buffers, and frees both when it ends: oidn-web's working
// memory alone is hundreds of MB to a few GB (see TILE_SIZE). Between runs only
// the device and the model files' bytes (0.6-7.7 MB each) are kept; rebuilding
// a network from them costs ~20 ms.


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
//(the model files are not in git: they come from the oidn-web repo's weights/)
const MODEL_DIR = '/assets/oidn/';

//the largest tile the network runs on, in pixels a side. oidn-web runs square
//tiles: an image that fits runs as one square of its longer side, a bigger one
//as several squares of this size. Its working memory follows the square's area
//(Standard ~300 bytes a pixel: 1280 ~0.5 GB, 1920 ~1.1 GB, 2560 ~2 GB, for the
//length of a run). Bigger tiles are faster, since every tile adds an
//overlapping border. Measured on an M2, Standard: 1920x1080 1.3 s at 1920 and
//up, 1.5 s at 1280; 2560x1600 2.4 s at 2560, 3.1 s at 1280 (oidn-web's own
//adaptive ~500 px tiles: 2.8 s and 5.2 s). The overlap is half the network's
//reach, so tile size is not meant to change the image (not yet checked).
const TILE_SIZE = 2560;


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

//scale the colour of an RGBA array by s, in place (alpha untouched)
function scaleColor(px, s){
    for(let i = 0; i < px.length; i += 4){
        px[i] *= s; px[i + 1] *= s; px[i + 2] *= s;
    }
    return px;
}


class OIDN {

    //WebGPU present at all (an adapter can still be refused: see _device)
    static get supported(){ return typeof navigator !== 'undefined' && !!navigator.gpu; }

    static get models(){ return MODELS; }

    constructor(){
        this.device = null;         //one GPUDevice for every run
        this.adapterInfo = null;
        this.weights = {};          //model name -> promise of its file's bytes
        this.current = null;        //the latest run's {cancelled}, for cancel()
        this.lastRun = Promise.resolve();   //settles once the latest run is over (see run)
    }

    //the latest run resolves to null. It still finishes its GPU work (a tile
    //half-done can't be freed from under it), then frees everything as usual.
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
        this.device.lost.then((info) => {
            console.warn(`denoiser: WebGPU device lost (${info.message})`);
            this.device = null;
        });
        return this.device;
    }

    //a model file's bytes, fetched the first time. A missing file is named
    //plainly: the files are not in git, and oidn-web would only report a failed
    //parse. (Vite answers a missing file with its index page, hence the type check.)
    _weights(model){
        if(!MODELS[model]) throw new Error(`denoiser: no model '${model}'`);
        let url = MODEL_DIR + MODELS[model].file;
        this.weights[model] ??= fetch(url).then((res) => {
            if(!res.ok || (res.headers.get('content-type') ?? '').includes('text/html')){
                throw new Error(`model file ${url} is missing (it is not in git: copy it from the oidn-web repo's weights/ into public${MODEL_DIR})`);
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

    async _run({color, albedo, normal, width, height, model = 'standard', onProgress}, job){
        let weights = await this._weights(model);
        let device  = await this._device();
        let {initUNetFromBuffer} = await import('oidn-web');
        if(job.cancelled) return null;

        let unet = null, buffers = [];
        try {
            unet = await initUNetFromBuffer(weights, {device, adapterInfo: this.adapterInfo},
                {aux: true, hdr: true, precision: 'auto', dynamicTile: false, maxTileSize: TILE_SIZE});

            //inputs are STORAGE (oidn-web reads them), COPY_DST (written here) and
            //COPY_SRC (its first tile seeds the output by copying the colour input)
            let bytes = width * height * 16;
            let buffer = (usage) => { let b = device.createBuffer({size: bytes, usage}); buffers.push(b); return b; };
            let input = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC;
            let colorBuf = buffer(input), albedoBuf = buffer(input), normalBuf = buffer(input);
            let staging = buffer(GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST);

            let scale = autoExposure(color);
            device.queue.writeBuffer(colorBuf,  0, scaleColor(color.slice(), scale));
            device.queue.writeBuffer(albedoBuf, 0, albedo);
            device.queue.writeBuffer(normalBuf, 0, normal);

            let out = await new Promise((resolve, reject) => unet.tileExecute({
                color:  {data: colorBuf,  width, height},
                albedo: {data: albedoBuf, width, height},
                normal: {data: normalBuf, width, height},
                progress: (_out, _tileData, _tile, i, n) => onProgress?.(i + 1, n),
                done:  (o) => resolve(o.data),
                error: reject,
            }));
            if(job.cancelled) return null;

            //the output buffer is oidn-web's own and goes with the network: copy it out
            let enc = device.createCommandEncoder();
            enc.copyBufferToBuffer(out, 0, staging, 0, bytes);
            device.queue.submit([enc.finish()]);
            await staging.mapAsync(GPUMapMode.READ, 0, bytes);
            let result = new Float32Array(staging.getMappedRange(0, bytes).slice(0));
            staging.unmap();
            return scaleColor(result, 1 / scale);
        } finally {
            unet?.dispose();
            for(let b of buffers) b.destroy();
        }
    }
}


export default OIDN;
