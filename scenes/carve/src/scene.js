// A sphere, a box and a bottle cut by the same lattice at different seeds.
// Each octave halves the spacing. At gain 0.5 the field amplitude
// halves as well. Above 0.5 the steeper field needs shorter steps.
import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss, metal, colorRamp} from '../../../js/presets/index.js';

const erosion = knob('erosion', {
    label: 'Erosion',
    min: 0,
    max: 1,
    step: 0.005,
    value: 0.85,
});
const gain = knob('gain', {
    label: 'Octave Gain',
    min: 0.3,
    max: 0.7,
    step: 0.005,
    value: 0.5,
});
const blend = knob('blend', {
    label: 'Bite Softness',
    min: 0.02,
    max: 0.4,
    step: 0.005,
    value: 0.15,
});
const detail = knob('detail', {
    label: 'Octaves',
    type: 'int',
    min: 1,
    max: 9,
    step: 1,
    value: 6,
});

// Every base gets the same erosion. Only the seed differs.
const eaten = seed => ({octaves: detail, erosion, gain, blend, seed});

const stoneCol = [0.52, 0.47, 0.40];
const ironCol = [0.31, 0.16, 0.10];
const copperCol = [0.62, 0.35, 0.18];

export default scene({
    objects: [
        // Noise at the local point darkens and roughens the stone in patches.
        solid('rock', {
            at: [-2.9, 2, 0.4],
            shape: lib.ball({radius: 1.9}).carve(eaten(0)),
            material: gloss({
                diffuse: colorRamp(glsl`fbm(6.0*q)`, {
                    from: ironCol,
                    to: stoneCol,
                    min: 0.35,
                    max: 0.7,
                }),
                gloss: 0.02,
                roughness: glsl`sq(mix(0.75, 0.45, fbm(6.0*q)))`,
            }),
        }),
        // The flat faces of the box survive between the bites.
        solid('block', {
            at: [1.4, 1.7, -0.6],
            shape: lib.box({halfSize: [1.6, 1.6, 1.6]}).carve(eaten(17)),
            material: gloss({
                diffuse: glsl`mix(${{stoneCol}}, vec3(0.72, 0.70, 0.66), fbm(5.0*q))`,
                gloss: 0.03,
                roughness: 0.25,
            }),
        }),
        // The bottle keeps a readable silhouette after carving.
        solid('nugget', {
            at: [4, 0, 2.4],
            shape: lib.bottle({
                baseRadius: 1.25,
                baseHeight: 1.5,
                neckRadius: 0.3,
                neckHeight: 1,
                thickness: 0.1,
                rounded: 0.1,
                smoothJoin: 0.3,
                bump: 1,
            }).carve(eaten(93)),
            material: metal({
                specular: glsl`mix(${{copperCol}}, vec3(0.75, 0.55, 0.35), fbm(8.0*q))`,
                roughness: glsl`sq(mix(0.45, 0.2, fbm(8.0*q)))`,
            }),
        }),
    ],
    lights: [
        sphereLight({
            name: 'lamp',
            at: [-4, 8.5, 5],
            radius: 1.4,
            color: [1, 0.95, 0.88],
            power: knob('lampPower', {
                label: 'Lamp Power',
                min: 0,
                max: 90,
                step: 0.5,
                value: 30,
            }),
        }),
    ],
    environment: room({
        center: [0, 6, 0],
        half: [10, 6, 10],
        knobs: {roomLight: {max: 3, value: 1}},
    }),
});
