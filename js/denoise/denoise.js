// Imported on the first request. Vite bundles the weights as
// local files. Only the models we actually use cross the network.
import {loadDenoiser} from 'oidn-webgpu';
import standard from '../../weights/rt_hdr_alb_nrm.tza?url';
import high from '../../weights/rt_hdr_calb_cnrm_large.tza?url';
import albedoModel from '../../weights/rt_alb_large.tza?url';
import normalModel from '../../weights/rt_nrm_large.tza?url';
import {inputScale} from './exposure.js';
import {flipRows, convert, toSRGB, toLinear} from './images.js';

// Keep the small weight files between clicks. Release each model's GPU
// workspace as soon as its pass finishes, especially for HD renders.
const weights = new Map();

async function load(url, signal){
    if(!weights.has(url)){
        const response = await fetch(url, {signal});
        if(!response.ok) throw new Error('Could not load denoising weights');
        weights.set(url, await response.arrayBuffer());
    }
    return weights.get(url);
}

// Encode signed normals only after averaging. Leave the picking distance out.
function pack(image, normal){
    const {width, height, data} = image.read();
    const pixels = new ImageData(width, height);
    for(let i = 0; i < data.length; i += 4){
        for(let c = i; c < i + 3; c++){
            const x = normal ? 0.5 + 0.5 * data[c] : data[c];
            pixels.data[c] = 255 * x;
        }
        pixels.data[i + 3] = 255;
    }
    return flipRows(pixels);
}

// Read both counts and all the pixels before yielding to WebGPU. The
// next animation frame can immediately reuse the film's textures.
export function snapshot(render, guides){
    guides.packed ??= {
        albedo: pack(guides.albedo.image, false),
        normal: pack(guides.normals.image, true),
    };
    const color = render.image.read();
    for(let i = 3; i < color.data.length; i += 4) color.data[i] = 1;
    return {color: flipRows(color), guides: guides.packed,
            samples: render.samples, guideSamples: guides.samples};
}

export async function denoise({color, guides}, highQuality, signal, status){
    let device;
    async function filter(label, url, inputs, hdr = false){
        signal.throwIfAborted();
        status(label);
        const bytes = await load(url, signal);
        signal.throwIfAborted();
        const model = await loadDenoiser(bytes, {device, hdr});
        device = model.getDevice();
        try {
            signal.throwIfAborted();
            const {output} = await model.denoise(inputs, {
                signal,
                inputScale: hdr ? inputScale(inputs.color) : undefined,
                progress: ({index, count}) => status(label, (index + 1) / count),
            });
            return output;
        } finally {
            model.dispose();
        }
    }

    try {
        let {albedo,normal} = guides;
        if(highQuality){
            // Match native OIDN's cleanAux workflow. Normals are already
            // encoded in [0, 1], exactly the normal-only model's input.
            albedo = await filter('Albedo', albedoModel, {color: convert(structuredClone(albedo), toSRGB)});
            convert(albedo, toLinear);
            normal = await filter('Normals', normalModel, {color: normal});
        }

        signal.throwIfAborted();
        const output = await filter('Denoising', highQuality ? high : standard, {color, albedo, normal}, true);
        signal.throwIfAborted();
        return flipRows(output);
    } finally {
        device?.destroy();
    }
}
