import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {recipe, studio} from '../../../js/presets/index.js';
import source from './waves.glsl?raw';

// Give the color function a default bend and a polished finish.
const enamel = recipe(source, {
    bend: 0.12,
    ink: [0.01, 0.07, 0.35],
    gloss: 0.06,
    roughness: 0.22,
});
const bend = knob('bend', {label: 'Right bend', min: 0, max: 0.36, value: 0});
const tile = lib.box({halfSize: [0.99, 0.1, 1.15]}).round(0.04);

export default scene({
    objects: [
        solid('left', {
            at: [-1.1, 0.14, 0],
            shape: tile,
            material: enamel(),
        }),
        solid('right', {
            at: [1.1, 0.14, 0],
            shape: tile,
            material: enamel({bend, ink: [0.56, 0.055, 0.014]}),
        }),
    ],
    environment: studio(),
});
