import {scene, group, solid, lib, trace, knob} from '../../../js/scenegen/index.js';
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
const depth = knob('tintDepth', {
    label: 'Right tint depth',
    min: 0.03,
    max: 0.8,
    step: 0.005,
    value: 0.23,
});

// Same polished stone and same cut. Only the use of the veins changes.
const stone = subsurface({
    meanFreePath: flight,
    gloss: 0.17,
    roughness: 0.065,
});
const veins = patterns.marble({width, scale: 1.6}).color;
// Left, tint light as it crosses the surface.
const surface = stone.with({diffuse: veins});
// Right, sample the tint at entry and absorb light over the distance traveled.
const interior = stone.with({tint: veins, depth});

const shade = lib.ball({radius: 1}).shell(0.07);
const foot = lib
    .cylinder({radius: 0.52, halfHeight: 0.12, rounding: 0.02})
    .subtract(lib.ball({radius: 1.071}).translate([0, 1.17, 0]));
const brass = metal({specular: metals.brass, roughness: 0.21});

function lamp(name, x, material) {
    return group(name, [
        solid('shade', {
            at: [0, 1.29, 0],
            shape: shade,
            material,
        }),
        solid('foot', {
            at: [0, 0.12, 0],
            shape: foot,
            material: brass,
        }),
    ]).translate([x, 0, 0]);
}

function bulb(name, x) {
    return sphereLight({name, at: [x, 1.29, 0], radius: 0.8, power, color: [1, 0.62, 0.29]});
}

function strip(name, side) {
    return quadLight({
        name, at: [side * 7, 2.7, 0.2],
        u: [0, 0, 0.4], v: [0, 2.4, 0], power: 2.5,
    });
}

const spacing = 1.29;

export default scene({
    march: {interior: 'march'},
    objects: [
        lamp('left', -spacing, surface),
        lamp('right', spacing, interior),
    ],
    lights: [
        bulb('leftBulb', -spacing),
        bulb('rightBulb', spacing),
        // The polished stone catches the window even with the bulb off.
        quadLight({
            name: 'window', at: [0, 8, 4],
            u: [2.2, 0, 0], v: [0, 0.75, -1.5],
            power: 8, color: [0.76, 0.88, 1],
        }),
        strip('leftStrip', -1),
        strip('rightStrip', 1),
    ],
    environment: trace.halfSpace('desk', {
        normal: [0, 1, 0],
        material: slate(),
    }),
    sky: {type: 'gradient', top: [0.32, 0.39, 0.55], bottom: [0.012, 0.017, 0.03]},
});
