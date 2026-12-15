import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {matte, gloss, studio} from '../../../js/presets/index.js';

const pigment = knob('pigment', {
    type: 'color',
    label: 'Pigment',
    value: [0.54, 0.075, 0.03],
});
const shine = knob('shine', {
    label: 'Gloss',
    max: 0.5,
    value: 0.13,
});
const roughness = knob('paintRoughness', {
    label: 'Roughness',
    value: 0.1,
});

// A broad curved face makes the shape of each reflection easy to see.
const pebble = lib.ball({radius: 1}).scale([1, 0.65, 0.85]);

export default scene({
    objects: [
        solid('plain', {
            at: [-1.1, 0.65, 0],
            shape: pebble,
            material: matte({diffuse: pigment}),
        }),
        solid('coated', {
            at: [1.1, 0.65, 0],
            shape: pebble,
            material: gloss({diffuse: pigment, gloss: shine, roughness}),
        }),
    ],
    environment: studio(),
});
