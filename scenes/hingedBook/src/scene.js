import {scene, solid, group, lib, knob} from '../../../js/scenegen/index.js';
import {matte, gloss, metal, metals, studio} from '../../../js/presets/index.js';

const angle = knob('opening', {
    label: 'Opening angle',
    min: 0,
    max: 90,
    value: 34,
});
const binding = gloss({diffuse: [0.025, 0.14, 0.23]});
const cover = lib.box({halfSize: [1.25, 0.04, 0.85]});

// The back edge lies on the x axis. The brass disk travels with the cover.
const front = group('front', [
    solid('board', {
        at: [0, 0.04, 0.85],
        shape: cover,
        material: binding,
    }),
    solid('seal', {
        at: [0, 0.09, 0.85],
        shape: lib.cylinder({radius: 0.32, halfHeight: 0.01, rounding: 0}),
        material: metal({specular: metals.brass, roughness: 0.23}),
    }),
]);

export default scene({
    objects: [
        solid('bottom', {
            at: [0, 0.04, 0],
            shape: cover,
            material: binding,
        }),
        solid('spine', {
            at: [0, 0.24, -0.825],
            shape: lib.box({halfSize: [1.25, 0.16, 0.025]}),
            material: binding,
        }),
        solid('pages', {
            at: [0, 0.24, 0],
            shape: lib.box({halfSize: [1.2, 0.16, 0.8]}),
            material: matte({diffuse: [0.87, 0.77, 0.56]}),
        }),
        front.rotate([-1, 0, 0], angle).translate([0, 0.4, -0.85]),
    ],
    environment: studio(),
});
