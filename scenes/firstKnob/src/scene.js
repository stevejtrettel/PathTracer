import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

// Use the same slider for the gold sphere's radius and the height of its center.
const radius = knob('goldRadius', {
    label: 'Gold radius',
    min: 0.1,
    max: 1.2,
    value: 0.65,
});

export default scene({
    objects: [
        solid('jade', {
            at: [-1.1, 1, 0],
            shape: lib.ball({radius: 1}),
            material: gloss({diffuse: [0.025, 0.32, 0.28]}),
        }),
        solid('gold', {
            at: [1.1, radius, 0],
            shape: lib.ball({radius}),
            material: metal({specular: metals.gold}),
        }),
    ],
    environment: studio(),
});
