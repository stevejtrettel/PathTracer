import {solid, lib, glsl, knob, profile} from '../../../js/scenegen/index.js';
import {gradedIndex, metal, metals, walnut, windowRoom} from '../../../js/presets/index.js';

export const sphere = lib.ball({radius: 1});
export const mass = knob('mass', {
    label: 'Mass',
    min: 0,
    max: 0.18,
    value: 0.078,
    step: 0.002,
});

// Normalize at the rim. Both paperweights have the same glass-air interface
// and the entire sphere becomes ordinary glass when the mass reaches zero.
export const crystal = gradedIndex({
    ior: glsl`1.5*pow((1.0 + ${mass}/max(length(q), 1e-4))/(1.0 + ${mass}), 2.0)`,
});

// A rolled lip seats the unit sphere just above the turned brass foot.
export const center = x => [x, 1.078, 0];
const band = (radius, y, width, height) => profile.box({
    halfSize: [width, height], rounding: 0.009,
}).translate([radius, y]).revolve();

const lip = lib.torus({ringRadius: 0.43, tubeRadius: 0.045}).rotateX(90)
    .translate([0, 0.125, 0]);
const base = lip.union(band(0.435, 0.067, 0.036, 0.048))
    .union(band(0.46, 0.022, 0.08, 0.022));
export const foot = (name, x) => solid(name, {
    at: [x, 0, 0],
    shape: base,
    material: metal({specular: metals.brass, roughness: 0.24}),
});

const desk = walnut({scale: 1.6, figure: 0.42, gloss: 0.1, roughness: 0.25});

export function study(power, fill, table = desk) {
    const room = windowRoom({table, power, fill, windowZ: 2.5});
    return {
        ...room,
        environment: room.environment.filter(panel => panel.name !== 'cabinet'),
        sky: {type: 'gradient', top: [0.19, 0.24, 0.29], bottom: [0.028, 0.034, 0.05]},
    };
}
