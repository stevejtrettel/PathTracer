import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {marble, backlitTable} from '../../../js/presets/index.js';

const frost = knob('frost', {
    label: 'Center roughness',
    min: 0.035,
    max: 0.85,
    step: 0.005,
    value: 0.68,
});
const transmission = knob('transmission', {
    label: 'Right transmission',
    min: 0,
    max: 1,
    value: 1,
});

// Both variations start with the same polished stone.
const stone = marble({scale: 1.45, width: 0.06});
const polished = stone.with({gloss: 0.18, roughness: 0.035});
const frosted = polished.with({roughness: frost});
const translucent = polished.with({
    transmit: transmission,
    ior: 1.4,
    meanFreePath: 0.38,
    scatter: 1,
});

// An off-center opening leaves a thin edge for light to pass through.
const opening = lib.ball({radius: 1})
    .scale([0.42, 0.62, 1.2])
    .translate([0.12, 0.23, 0]);
const sculpture = lib.ball({radius: 1})
    .scale([0.9, 1.28, 0.32])
    .subtract(opening, {blend: 0.26})
    .rotateZ(-19)
    .rotateY(19)
    .translate([0, 1.08, 0])
    .intersect(lib.halfSpace({normal: [0, -1, 0]}));

function sample(name, x, material) {
    return solid(name, {
        at: [x, 0, 0],
        shape: sculpture,
        material,
    });
}

export default scene({
    march: {interior: 'march'},
    objects: [
        sample('polished', -2.18, polished),
        sample('frosted', 0, frosted),
        sample('translucent', 2.18, translucent),
    ],
    environment: backlitTable(),
});
