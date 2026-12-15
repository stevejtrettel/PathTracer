import {scene, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
import {
    patterns,
    subsurface,
    metal,
    metals,
    slate,
    sphereLight,
    quadLight,
} from '../../../js/presets/index.js';

const power = knob('power', {
    label: 'Bulb power',
    min: 0,
    max: 32,
    value: 2.4,
});
const width = knob('width', {
    label: 'Vein width',
    min: 0.01,
    max: 0.12,
    step: 0.005,
    value: 0.055,
});
const flight = knob('flight', {
    label: 'Mean free path',
    min: 0.015,
    max: 0.4,
    step: 0.005,
    value: 0.095,
});
const shade = subsurface({
    tint: patterns.marble({width, scale: 1.6}),
    depth: 0.23,
    meanFreePath: flight,
    gloss: 0.17,
    roughness: 0.065,
});

export default scene({
    objects: [
        solid('shade', {
            at: [0, 1.29, 0],
            shape: lib.ball({radius: 1}).shell(0.07),
            material: shade,
        }),
        solid('foot', {
            at: [0, 0.12, 0],
            shape: lib
                .cylinder({radius: 0.52, halfHeight: 0.12, rounding: 0.02})
                .subtract(lib.ball({radius: 1.071}).translate([0, 1.17, 0])),
            material: metal({specular: metals.brass, roughness: 0.21}),
        }),
    ],
    lights: [
        sphereLight({at: [0, 1.29, 0], radius: 0.8, power, color: [1, 0.62, 0.29]}),
        // The polished stone catches the window even with the bulb off.
        quadLight({
            name: 'window', at: [-4, 7, 5],
            u: [1.2, 0, 0.96], v: [0, 2.1, 0],
            power: 8, color: [0.76, 0.88, 1],
        }),
        quadLight({
            name: 'strip', at: [5, 2.7, 0.2],
            u: [0, 0, 0.36], v: [0, 2.4, 0], power: 3,
        }),
    ],
    environment: trace.halfSpace('desk', {
        normal: [0, 1, 0],
        material: slate(),
    }),
    sky: {type: 'gradient', top: [0.32, 0.39, 0.55], bottom: [0.012, 0.017, 0.03]},
});
