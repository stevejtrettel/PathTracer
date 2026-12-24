import {scene, solid, shapes, knob, lib} from '../../../js/scenegen/index.js';
import {glass, portraitStudio, metal, metals, quadLight} from '../../../js/presets/index.js';
import source from './orbit.glsl?raw';

const {orbit} = shapes(source);
const twist = knob('twist', {
    label: 'Turn per bead',
    min: 0.19,
    max: 0.49,
    step: 0.01,
    value: 0.39,
});
const index = knob('index', {
    label: 'Crystal index',
    min: 1,
    max: 1.5,
    value: 1.21,
});

// In cross section the globe touches the gold tube. The line between their
// centers has length globe + tube and horizontal component ring.
const globe = 1.04;
const ring = 0.39;
const tube = 0.041;
const height = tube + Math.sqrt((globe + tube) ** 2 - ring ** 2);

export default scene({
    objects: [
        solid('spirals', {
            shape: orbit({twist}),
            materials: {
                honey: glass({
                    ior: 1.6,
                    tint: [0.99, 0.34, 0.033],
                    depth: 0.146,
                    roughness: 0.009,
                }),
                sea: glass({
                    ior: 1.6,
                    tint: [0.008, 0.35, 0.49],
                    depth: 0.146,
                    roughness: 0.009,
                }),
            },
        }).rotateX(58).rotateY(-7).rotateZ(28),
        solid('crystal', {
            shape: lib.ball({radius: globe}).shell({inward: 0.026, outward: 0}),
            material: glass({ior: index, roughness: 0.003}),
        }),
        solid('ring', {
            at: [0, tube - height, 0],
            shape: lib.torus({ringRadius: ring, tubeRadius: tube}).rotateX(90),
            material: metal({specular: metals.gold, roughness: 0.21}),
        }),
    ],
    environment: portraitStudio({
        size: 1.3,
        floor: -height,
        color: [0.34, 0.37, 0.40],
    }).environment,
    lights: [
        quadLight({
            name: 'window', at: [-3.6, 4.5, -1.8], u: [0.52, 0.4, 0], v: [0, 0, 2.1],
            power: 10, color: [1, 0.88, 0.7],
        }),
        quadLight({
            name: 'rim', at: [4, 0.25, -2.7], u: [0.18, 0, 0.28], v: [0, 2, 0],
            power: 13, color: [0.7, 0.85, 1],
        }),
        quadLight({
            name: 'strip', at: [-3.3, 1.8, 2], u: [0.15, 0, 0.24], v: [0, 1.5, 0], power: 5,
        }),
    ],
    sky: {type: 'gradient', top: [0.33, 0.38, 0.44], bottom: [0.025, 0.019, 0.015]},
    march: {epsilon: 0.000008, normalEpsilon: 0.000016, maxSteps: 460},
});
