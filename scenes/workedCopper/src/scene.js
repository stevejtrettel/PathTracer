import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {metal, metals, studio} from '../../../js/presets/index.js';

const depth = knob('cutDepth', {
    label: 'Cut depth',
    min: 0,
    max: 0.038,
    step: 0.001,
    value: 0.024,
});

const copper = metal({specular: metals.copper, gloss: 0.86, roughness: 0.22});
const blank = lib.cylinder({radius: 0.84, halfHeight: 0.51, rounding: 0.09});
const cavity = lib.cylinder({radius: 0.74, halfHeight: 0.6, rounding: 0.1})
    .translate([0, 0.21, 0]);
const foot = lib.cylinder({radius: 0.705, halfHeight: 0.06, rounding: 0.025})
    .translate([0, -0.51, 0]);

const hammered = blank.hammer({scale: 0.23, depth});
const fluted = blank.flute({direction: [0, 1, 0], spacing: 0.14, depth});

// Hollow all three cups last so the insides keep the same smooth finish.
function cup(name, outside, x) {
    return solid(name, {
        at: [x, 0.57, 0],
        shape: outside.union(foot).subtract(cavity, {blend: 0.018}),
        material: copper,
    });
}

export default scene({
    objects: [
        cup('smooth', blank, -1.98),
        cup('hammered', hammered, 0),
        cup('fluted', fluted, 1.98),
    ],
    environment: studio({size: 1.4, color: [0.045, 0.094, 0.115]}),
});
