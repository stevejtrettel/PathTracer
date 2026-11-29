// Await the public native executor, one bounded CPU/GPU tile at a time.
// Origins stay on the network's 16-pixel pooling grid. Only out-of-image
// pixels are zero padded: a flat GPU buffer must never wrap into the next row.
// The HDR transfer constants are the OIDN PU curve, as used by oidn-web
// (MIT, copyright 2024 pissang; see third-party/oidn-web-LICENSE.txt).
const a = 1.41283765e3, b = 1.64593172, c = 4.31384981e-1, d = -2.94139609e-3;
const e = 1.92653254e-1, f = 6.26026094e-3, g = 9.98620152e-1;
function forward(y){
    return y <= 1.5794576e-6 ? a*y : y <= 3.22087631e-2 ? b*y**c+d : e*Math.log(y+f)+g;
}
function inverse(x){
    return x <= 2.23151711e-3 ? x/a : x <= 3.70974749e-1 ? ((x-d)/b)**(1/c) : Math.exp((x-g)/e)-f;
}
const maximum = forward(65504);
const align = n => Math.ceil(n / 16) * 16;

// One device-loss listener, with removable waiters. Racing every tile against
// the same never-settling device.lost promise would retain its completed output
// arrays in that promise's reactions for the entire lifetime of the device.
const devices = new WeakMap();
function deviceState(device){
    if(devices.has(device)) return devices.get(device);
    const state = {error: null, waiters: new Set()};
    devices.set(device,state);
    device.lost.then(info=>{
        state.error = new Error(`WebGPU device lost: ${info.message}`);
        for(const reject of state.waiters) reject(state.error);
        state.waiters.clear();
    });
    return state;
}
function withDeviceLoss(promise, device){
    const state = deviceState(device);
    return new Promise((resolve,reject)=>{
        state.waiters.add(reject);
        Promise.resolve(promise).then(value=>{state.waiters.delete(reject);resolve(value);},
            err=>{state.waiters.delete(reject);reject(err);});
        if(state.error){state.waiters.delete(reject);reject(state.error);}
    });
}

export function networkTiles(width, height, edge, halo){
    const tiles = [];
    for(let y = 0; y < height; y += edge) for(let x = 0; x < width; x += edge){
        const w = Math.min(edge, width-x), h = Math.min(edge, height-y);
        const sx = Math.max(0,x-halo), sy = Math.max(0,y-halo);
        tiles.push({x,y,w,h,sx,sy,
            sw:align(Math.min(width-sx,x-sx+w+halo)),
            sh:align(Math.min(height-sy,y-sy+h+halo))});
    }
    return tiles;
}

export async function executeTiles(network, inputs, job, onProgress){
    const {device,color,albedo,normal,width,height,inputScale,edge,halo} = inputs;
    const tiles = networkTiles(width,height,edge,halo);
    const result = color.slice(); //retain alpha (the raw accumulation weight)
    for(let n = 0; n < tiles.length; n++){
        if(job.cancelled) return null;
        const t = tiles[n], input = new Float32Array(t.sw*t.sh*9);
        for(let y=0;y<t.sh;y++) for(let x=0;x<t.sw;x++){
            if(t.sx+x>=width || t.sy+y>=height) continue;
            const src=((t.sy+y)*width+t.sx+x)*4, dst=(y*t.sw+x)*9;
            for(let k=0;k<3;k++){
                input[dst+k]=forward(Math.max(0,color[src+k])*inputScale)/maximum;
                input[dst+3+k]=albedo[src+k]; input[dst+6+k]=normal[src+k];
            }
        }
        const output = await withDeviceLoss(network.executeCPU(input,t.sw,t.sh),device);
        await withDeviceLoss(device.queue.onSubmittedWorkDone(),device);
        if(job.cancelled) return null;
        for(let y=0;y<t.h;y++) for(let x=0;x<t.w;x++){
            const src=((t.y-t.sy+y)*t.sw+t.x-t.sx+x)*3, dst=((t.y+y)*width+t.x+x)*4;
            for(let k=0;k<3;k++){
                const value=inverse(output[src+k]*maximum)/inputScale;
                if(!Number.isFinite(value)) throw new Error('Denoiser returned non-finite pixels');
                result[dst+k]=Math.max(0,value);
            }
        }
        onProgress?.(n+1,tiles.length);
        await new Promise(resolve=>setTimeout(resolve,0));
    }
    return result;
}
