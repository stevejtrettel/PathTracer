import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, matte} from '../../../js/presets/index.js';
import trefoilSource from './trefoil.glsl?raw';

// The (2,3) torus knot as a square-section tube. The tube is thin next to the
// knot, so the knot is drawn large enough to show its three crossings.

const {trefoil} = shapes(trefoilSource);

const knotSize = knob('knotSize', {
    label: 'Knot Size',
    min: 2,
    max: 14,
    step: 0.1,
    value: 6.5,
});

export default scene({
    objects: [
        solid('knot', {
            at: [0, 5.2, 0],
            shape: trefoil({size: knotSize}),
            material: matte({diffuse: [0.8, 0.72, 0.6]}),
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [8, 16, 12], radius: 3.5, power: 135}),
    ],
    environment: room({center: [0, 11, 0], half: [16, 11, 26], knobs: {roomLight: {value: 0.5}}}),
});
