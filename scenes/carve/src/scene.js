//=====================================================================
// CARVE — erosion as an operator: the SAME carve, over three different bases.
//
// .carve() is the structural opposite of .displace(). Displacement ADDS a height
// field, which is not a distance field, so scenes/rock pays a Lipschitz divisor
// at every march step and has to inflate its bound. This SUBTRACTS a distance
// field — an fbm of sphere lattices, smooth-maxed out of the solid (IQ's
// fbmSDF) — and stays a distance field, so the detail marches at full speed and
// the UNCARVED base is still a valid bound.
//
// The demo is the generality: one wrapper, a sphere / a box / a gem, each eaten
// by the same erosion. `gain` is live because it is the honest dial — at 0.5 and
// below every octave is 1-Lipschitz and the field is a true distance function;
// above it the operator starts dividing, which is the marcher's speed.
//=====================================================================

import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss, metal, colorRamp} from '../../../js/presets/index.js';


const erosion = knob('erosion', {label: 'Erosion',      min: 0.0, max: 1.0, step: 0.005, value: 0.85});
const gain    = knob('gain',    {label: 'Octave Gain',  min: 0.3, max: 0.7, step: 0.005, value: 0.5});
const blend   = knob('blend',   {label: 'Bite Softness', min: 0.02, max: 0.4, step: 0.005, value: 0.15});
const detail  = knob('detail',  {label: 'Octaves', type: 'int', min: 1, max: 9, step: 1, value: 6});

//the same erosion on every base — only the seed and the base differ
const eaten = (seed) => ({octaves: detail, erosion, gain, blend, seed});

const stoneCol  = [0.52, 0.47, 0.40];
const ironCol   = [0.31, 0.16, 0.10];
const copperCol = [0.62, 0.35, 0.18];


export default scene({
    objects: [

        //a carved SPHERE: the asteroid case
        solid('rock', {
            at:    [-2.9, 2.0, 0.4],
            shape: lib.ball({radius: 1.9}).carve(eaten(0.0)),
            //the crevices are where the material should darken; with no data
            //channel yet, the local point does the job by hand
            material: gloss({
                diffuse:   colorRamp(glsl`fbm(6.0*q)`, {from: ironCol, to: stoneCol, min: 0.35, max: 0.7}),
                gloss:     0.02,
                roughness: glsl`sq(mix(0.75, 0.45, fbm(6.0*q)))`,
            }),
        }),

        //a carved BOX: IQ's own case, and the one that shows the flat faces
        //surviving between the bites
        solid('block', {
            at:    [1.4, 1.7, -0.6],
            shape: lib.box({halfSize: [1.6, 1.6, 1.6]}).carve(eaten(17.0)),
            material: gloss({
                diffuse:   glsl`mix(${{stoneCol}}, vec3(0.72, 0.70, 0.66), fbm(5.0*q))`,
                gloss:     0.03,
                roughness: 0.25,
            }),
        }),

        //a carved BOTTLE: a shape with no business being erodible, eroded anyway
        //— and the silhouette that makes the point, since you can still read it
        solid('nugget', {
            at:    [4.0, 0.0, 2.4],
            shape: lib.bottle({
                baseRadius: 1.25, baseHeight: 1.5,
                neckRadius: 0.3,  neckHeight: 1.0,
                thickness:  0.1,  rounded: 0.1, smoothJoin: 0.3, bump: 1.0,
            }).carve(eaten(93.0)),
            material: metal({
                specular:  glsl`mix(${{copperCol}}, vec3(0.75, 0.55, 0.35), fbm(8.0*q))`,
                roughness: glsl`sq(mix(0.45, 0.2, fbm(8.0*q)))`,
            }),
        }),
    ],

    lights: [
        sphereLight({
            name: 'lamp',
            at: [-4.0, 8.5, 5.0], radius: 1.4,
            color: [1.0, 0.95, 0.88],
            power: knob('lampPower', {label: 'Lamp Power', min: 0, max: 90, step: 0.5, value: 30}),
        }),
    ],

    environment: room({
        center: [0.0, 6.0, 0.0], half: [10.0, 6.0, 10.0],
        knobs: {roomLight: {max: 3, value: 1.0}},
    }),
});
