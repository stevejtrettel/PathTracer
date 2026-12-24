import {scene, solid, group, lib, profile, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, slate, windowRoom} from '../../../js/presets/index.js';

const chrome = metal({specular: metals.chrome, roughness: 0.075});
const steel = metal({
    specular: metals.iron,
    roughness: glsl`0.23 + 0.09*sin(330.*length(q.xz))`,
});

// Cut both races with the same circular tool.
const score = profile.circle({radius: 0.012}).translate([1.37, 0.292]);
const groove = profile.circle({radius: 0.241}).translate([1, 0]);

function race(radius){
    return profile.box({halfSize: [0.135, 0.29], rounding: 0.025})
        .translate([radius, 0])
        .subtract(groove)
        .subtract(score)
        .revolve();
}

const ball = lib.ball({radius: 0.235});
const bearing = group('bearing', [
    solid('inner', {
        shape: race(0.68),
        material: steel,
    }),
    solid('outer', {
        shape: race(1.32),
        material: steel,
    }),
    solid('balls', {
        shape: ball.translate([1, 0, 0]).radial(13),
        material: chrome,
    }),
]);

const loose = (name, x, z) => solid(name, {
    at: [x, 0.235, z],
    shape: ball,
    material: chrome,
});

export default scene({
    objects: [
        bearing.translate([-0.42, 0.29, 0]),
        loose('front', 1.05, 1.04),
        loose('pair', 1.48, 0.77),
        loose('back', 1.65, -0.55),
    ],
    environment: windowRoom({
        table: slate({scale: 0.5, gloss: 0.06}),
        power: 8,
        fill: 4,
    }),
});
