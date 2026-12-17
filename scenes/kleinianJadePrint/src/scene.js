// A Kleinian shape in translucent jade, in a dark room with one luminous wall.
import {trace, scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {subsurface, light, matte} from '../../../js/presets/index.js';
import source from '../../shared/kleinian/print.glsl?raw';

const {printKlein} = shapes(source);
const density = knob('density', {
    label: 'Pigment density',
    min: 0,
    max: 3,
    step: 0.01,
    value: 1,
});
const flight = knob('flight', {
    label: 'Mean free path',
    min: 0.02,
    max: 0.5,
    step: 0.005,
    value: 0.14,
});
const scatter = knob('sssScatter', {
    label: 'Interior scatter',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.67,
});
const power = knob('windowPower', {
    label: 'Window light',
    min: 0,
    max: 15,
    step: 0.1,
    value: 8.6,
});

const jade = subsurface({
    absorb: glsl`${density} * vec3(1.26, 0.195, 0.78)`,
    ior: 1.5,
    gloss: 0.12,
    roughness: 0.0016,
    meanFreePath: flight,
    scatter,
});

// The luminous wall behind the camera reflects in each rounded pocket.
const bounds = {at: [-7, 5.45, 12.5], halfSize: [13, 8.55, 17.5]};
const windowLight = trace.roomPanel('window', {
    ...bounds,
    outward: [0, 0, 1],
    material: light({emit: glsl`vec3(${power})`}),
});
const room = trace.room('room', {
    ...bounds,
    material: matte({diffuse: [0.015, 0.015, 0.015]}),
});

export default scene({
    objects: [
        solid('klein', {
            at: [-2, 0, -3],
            shape: printKlein({}),
            material: jade,
        }),
    ],
    lights: [windowLight],
    environment: room,
    march: {interior: 'march', epsilon: 0.00055, normalEpsilon: 0.00032, maxDist: 55},
});
