// Jasper and malachite are local recipes. Lapis comes from the library.
import {scene, solid, lib, trace, knob, glsl} from '../../../js/scenegen/index.js';
import {
    lapis, gloss, proceduralColor, slate, sphereLight, metal, metals,
} from '../../../js/presets/index.js';
import malachite from './malachite.glsl?raw';
import jasper from './jasper.glsl?raw';

const flecks = knob('flecks', {
    label: 'Pyrite size',
    min: 0,
    max: 2.5,
    value: 1.35,
});
const calcite = knob('calcite', {
    label: 'Calcite width',
    min: 0,
    max: 0.2,
    step: 0.001,
    value: 0.055,
});
const scale = knob('patternSize', {
    label: 'Pattern size',
    min: 0.4,
    max: 3,
    value: 1.35,
});
const polish = knob('polish', {
    label: 'Polish',
    min: 0,
    max: 1,
    value: 0.8,
});

const roughness = glsl`mix(0.45, 0.035, ${polish})`;
const red = proceduralColor(jasper, {scale, density: 3.5, radius: 0.42});
const green = proceduralColor(malachite, {scale, bands: 7, distortion: 0.3});

const stones = [
    gloss({name: 'jasperColor', diffuse: red, roughness}),
    lapis({scale, roughness, flecks, calcite}),
    gloss({name: 'malachiteColor', diffuse: green, roughness, gloss: 0.085}),
];

// A shallow brass ring touches the unit sphere at its inner lip.
const bore = 0.42;
const height = 0.18;
const seat = lib.cylinder({radius: 0.58, halfHeight: height/2, rounding: 0.018})
    .subtract(lib.cylinder({radius: bore, halfHeight: height, rounding: 0}));
const center = height + Math.sqrt(1 - bore*bore);

export default scene({
    objects: stones.flatMap((material, i) => {
        const x = (i - 1)*2.36;
        return [
            solid('stone' + i, {
                at: [x, center, 0],
                shape: lib.ball({radius: 1}),
                material,
            }),
            solid('seat' + i, {
                at: [x, height/2, 0],
                shape: seat,
                material: metal({specular: metals.brass, roughness: 0.26}),
            }),
        ];
    }),
    environment: trace.halfSpace('table', {
        normal: [0, 1, 0],
        material: slate({point: glsl`q.xzy`, scale: 2.4, gloss: 0.004, roughness: 0.85}),
    }),
    lights: [
        sphereLight({name: 'key', at: [-5, 7, 4], radius: 1.8, power: 13, color: [1, 0.93, 0.85]}),
        sphereLight({name: 'rim', at: [5, 6, -1.5], radius: 1.6, power: 5, color: [0.74, 0.86, 1]}),
    ],
    sky: {type: 'gradient', top: [0.44, 0.43, 0.41], bottom: [0.14, 0.12, 0.1]},
    march: {epsilon: 0.0001},
});
