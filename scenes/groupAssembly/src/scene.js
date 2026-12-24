import {scene, solid, group, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const size = knob('size', {
    label: 'Right piece size',
    min: 0.5,
    max: 1.4,
    value: 0.7,
});

// Put the origin at the bottom so every copy rests on the table.
const piece = group('piece', [
    solid('base', {
        at: [0, 0.18, 0],
        shape: lib.cylinder({radius: 0.64, halfHeight: 0.18, rounding: 0.06}),
        material: gloss({diffuse: [0.018, 0.26, 0.24]}),
    }),
    solid('ball', {
        at: [0, 0.82, 0],
        shape: lib.ball({radius: 0.46}),
        material: metal({specular: metals.brass, roughness: 0.16}),
    }),
]);

export default scene({
    objects: [
        piece.scale(1.35).translate([-1.75, 0, 0]),
        piece,
        piece.scale(size).translate([1.75, 0, 0]),
    ],
    environment: studio(),
});
