//=====================================================================
// FROSTED — a still life of frosted glass, for the denoiser's guides.
//
// This tracer frosts glass two ways, and the denoiser's guide images treat
// them differently (glsl/tracer/6Trace/debugPass.glsl, guideBounce):
//   ROUGH glass (the cube, the slab): light still crosses, but in jittered
//     directions. The rougher it is, the more often a guide ray stops on the
//     glass (white, its own normal) instead of following through: the blur
//     behind is already in the colour, and the guide keeps the glass's edges.
//   MILKY glass (the ball): only `transmit` of the light crosses; the rest
//     scatters off the surface like a white matte coat. A guide ray stops on
//     that part and follows the rest, so its guide is already a blend.
// Behind them, things with sharp, colourful detail to look through: a wire
// cube and a row of coloured balls. The cube's hard edges and the slab's thin
// rim are where a guide that shows only the blurred background could lose the
// glass's own shape.
//=====================================================================

import {scene, object, lib, knob, material} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, matte} from '../../../js/presets/index.js';


const roughness = knob('frostRough', {label: 'Frost Roughness', min: 0, max: 1, step: 0.01, value: 0.3});
const milky     = knob('milky',      {label: 'Ball Clarity',    min: 0, max: 1, step: 0.01, value: 0.8});

//rough glass: clear (every bit of light crosses) but jittered by the roughness
const roughGlass = material({surf: {transmit: 1, roughness: roughness},
                             interior: {ior: 1.5, absorb: [0.02, 0.02, 0.01]}}, 'roughGlass');

//the floor of the room is y = -1
export default scene({
    objects: [

        //---- the frosted things, in front ----
        object('cube', {
            at:     [-2.5, -0.35, -0.7],
            rotate: {axis: [0, 1, 0], angle: 30},
            shape:  lib.box({halfSize: [0.65, 0.65, 0.65]}),
            material: roughGlass,
        }),

        object('ball', {
            at:       [-0.8, -0.25, -0.4],
            shape:    lib.sphere({radius: 0.75}),
            material: glass({absorb: [0.05, 0.04, 0.02], ior: 1.5, transmit: milky}),
        }),

        object('slab', {
            at:     [0.9, -0.05, -0.8],
            rotate: {axis: [0, 1, 0], angle: -20},
            shape:  lib.box({halfSize: [0.9, 0.95, 0.07]}),
            material: roughGlass,
        }),

        //---- things to see through them, behind ----
        object('wire', {
            at:     [-2.4, -0.4, -2.8],
            rotate: {axis: [0, 1, 0], angle: 15},
            shape:  lib.boxFrame({halfSize: [0.6, 0.6, 0.6], edge: 0.05}),
            material: matte({diffuse: [0.9, 0.45, 0.1]}),
        }),

        object('red',   {at: [-0.9, -0.55, -2.6], shape: lib.sphere({radius: 0.45}), material: matte({diffuse: [0.8, 0.12, 0.1]})}),
        object('green', {at: [ 0.2, -0.55, -2.9], shape: lib.sphere({radius: 0.45}), material: matte({diffuse: [0.15, 0.7, 0.2]})}),
        object('blue',  {at: [ 1.3, -0.55, -2.6], shape: lib.sphere({radius: 0.45}), material: matte({diffuse: [0.12, 0.25, 0.85]})}),

        sphereLight({at: [-7.0, 4.0, 2.0], radius: 1.5, color: [0.9, 0.9, 0.9], power: 100}),

        room({center: [-5.75, 6.5, -5.0], half: [14.25, 7.5, 15.0]}),
    ],
});
