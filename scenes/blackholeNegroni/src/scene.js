import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {tumbler} from '../../shared/bar/bar.js';
import {cocktailBar} from '../../shared/bar/cocktailBar.js';

const mass = knob('mass', {label: 'Mass', min: 0, max: 0.14, step: 0.002, value: 0.052});

// Match the index of air at the outer surface.
const lens = solid('lens', {
    at: [-0.32, 2.01, 2.06],
    shape: lib.ball({radius: 0.92}),
    material: gradedIndex({
        ior: glsl`pow(1.0 + ${mass}*potential(q, 0.92), 2.0)`,
    }),
});

export default scene({
    ...cocktailBar,
    objects: [
        lens,
        tumbler('negroni', 0.28, 0, {level: 0.55, absorb: [0.17, 1.82, 3.1], ior: 1.36}),
    ],
});
