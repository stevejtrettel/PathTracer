import {scene, solid, lib, knob, material} from '../../../js/scenegen/index.js';
import {windowRoom, matte} from '../../../js/presets/index.js';

const diffuse = knob('pigment', {
    label: 'Pigment',
    type: 'color',
    value: [0.52, 0.024, 0.007],
});
const roughness = knob('polish', {
    label: 'Roughness',
    min: 0.02,
    max: 0.55,
    value: 0.09,
});
const shine = knob('shine', {
    label: 'Center gloss',
    min: 0,
    max: 0.55,
    value: 0.12,
});

const lacquer = material({diffuse, roughness});

function pebble(name, x, reflectance) {
    return solid(name, {
        at: [x, 0.68, 0],
        shape: lib.ball({radius: 1}).scale([1, 0.68, 0.88]),
        material: lacquer.with({gloss: reflectance}),
    });
}

export default scene({
    objects: [
        pebble('low', -2.13, 0.015),
        pebble('middle', 0, shine),
        pebble('high', 2.13, 0.55),
    ],
    environment: windowRoom({table: matte({diffuse: [0.16, 0.125, 0.1]})}),
});
