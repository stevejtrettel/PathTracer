import {trace, scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, matte, subsurface, quadLight} from '../../../js/presets/index.js';
import source from './print.glsl?raw';

const {printKlein} = shapes(source);
const jade = knob('jade', {label: 'Jade', type: 'bool', value: false});
const density = knob('density', {
    label: 'Pigment density',
    min: 0,
    max: 2,
    step: 0.01,
    value: 1,
});
const flight = knob('flight', {
    label: 'Mean free path',
    min: 0.02,
    max: 1,
    step: 0.01,
    value: 0.13,
});
const scatter = knob('sssScatter', {
    label: 'Interior scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.56,
});
const front = knob('frontPower', {
    label: 'Front light',
    min: 0,
    max: 20,
    step: 0.1,
    value: 8,
});
const back = knob('backPower', {
    label: 'Backlight',
    min: 0,
    max: 8,
    step: 0.05,
    value: 3.65,
});

const foam = subsurface({
    absorb: glsl`${density} * (${jade} ? vec3(9.2, 2.15, 3.65) : vec3(2.15, 8.6, 6.85))`,
    meanFreePath: flight,
    scatter,
    ior: 1.22,
    gloss: 0.04,
    roughness: 0.038,
});

// The seahorse Kleinian against a charcoal wall. The same glass runs from the
// finest curls through the core. Absorption builds up with the distance
// traveled in it.
export const museum = scene({
    objects: [
        solid('klein', {
            at: [-2, -1, -3],
            shape: printKlein({}),
            material: foam,
        }),
    ],
    lights: [
        quadLight({
            name: 'window',
            at: [-3.6, 2.25, 2.45],
            u: [1.45, 0, 0.95],
            v: [0, 1.28, -0.64],
            color: [1, 0.925, 0.83],
            power: front,
        }),
        quadLight({
            name: 'ice',
            at: [0.6, 0, -2.4],
            u: [0.24, 0, 0.66],
            v: [0, 2.6, 0],
            color: [0.74, 0.91, 1],
            power: 3.25,
        }),
        quadLight({
            name: 'lowerRim',
            at: [-0.85, -1.55, -3.8],
            u: [0.78, 0, 0.16],
            v: [0, 0.68, -0.24],
            power: 1.75,
        }),
        sphereLight({name: 'back', at: [-2.9, 0.95, -4.38], radius: 1.04, power: back}),
    ],
    environment: trace.quad('wall', {
        at: [-2, 0, -5.95],
        u: [16, 0, 0],
        v: [0, 16, 0],
        material: matte({diffuse: [0.042, 0.041, 0.04]}),
    }),
    sky: {type: 'gradient', top: [0.125, 0.17, 0.23], bottom: [0.003, 0.005, 0.009]},
    march: {interior: 'march', epsilon: 0.00016, normalEpsilon: 0.00016, maxDist: 55},
});
