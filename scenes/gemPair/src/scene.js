import {scene, group, solid, lib, profile, knob} from '../../../js/scenegen/index.js';
import {agate, lapis, metal, metals, studio} from '../../../js/presets/index.js';

const bands = knob('agateBandsCount', {
    label: 'Agate bands',
    min: 3,
    max: 24,
    value: 10,
});
const flecks = knob('goldFlecks', {
    label: 'Pyrite size',
    min: 0,
    max: 2,
    value: 1.2,
});

// A low gold bezel holds the flat base of each dome.
const dome = lib
    .ball({radius: 1})
    .scale([1, 0.52, 1])
    .intersect(lib.halfSpace({normal: [0, -1, 0]}));
const rim = profile
    .box({halfSize: [0.045, 0.1], rounding: 0.035})
    .revolve(1.047)
    .union(lib.cylinder({
        radius: 1.04,
        halfHeight: 0.049,
        rounding: 0,
    }).translate([0, -0.05, 0]));
const gold = metal({specular: metals.gold, roughness: 0.14});

function jewel(name, material) {
    return group(name, [
        solid('stone', {
            shape: dome,
            material,
        }),
        solid('rim', {
            shape: rim,
            material: gold,
        }),
    ]);
}

const left = jewel('agateGem', agate({bands, scale: 1.5}));
const right = jewel('lapisGem', lapis({flecks, scale: 1.4}));

export default scene({
    objects: [
        left.translate([-1.16, 0.1, 0]),
        right.translate([1.16, 0.1, 0]),
    ],
    environment: studio({color: [0.035, 0.029, 0.039]}),
});
