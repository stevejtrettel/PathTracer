import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {subsurface, quadLight} from '../../../js/presets/index.js';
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
    value: 0.22,
});
const scatter = knob('sssScatter', {
    label: 'Interior scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.26,
});
const back = knob('backPower', {
    label: 'Backlight',
    min: 0,
    max: 8,
    step: 0.05,
    value: 3,
});

const foam = subsurface({
    absorb: glsl`${density} * (${jade} ? vec3(9.2, 2.15, 3.65) : vec3(2.15, 8.6, 6.85))`,
    meanFreePath: flight,
    scatter,
    ior: 1.22,
    gloss: 0.04,
    roughness: 0.01,
});

// The seahorse Kleinian, backlit. The same glass runs from the finest curls
// through the core. Absorption builds up with the distance traveled in it.
export const foamStudy = scene({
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
            at: [-4.9, 3, 0.8],
            u: [1.2, 0, 1.05],
            v: [0, 1.65, 0],
            power: 1.1,
        }),
        quadLight({
            name: 'ice',
            at: [0.6, 0, -2.4],
            u: [0.24, 0, 0.66],
            v: [0, 2.6, 0],
            color: [0.74, 0.91, 1],
            power: 2.5,
        }),
        quadLight({
            name: 'back',
            at: [-2.65, 0.85, -4.75],
            u: [1.85, 0, 0],
            v: [0, 2.3, 0],
            power: back,
        }),
    ],
    sky: {type: 'gradient', top: [0.125, 0.17, 0.23], bottom: [0.003, 0.005, 0.009]},
    march: {interior: 'march', epsilon: 0.00016, normalEpsilon: 0.00016, maxDist: 55},
});
