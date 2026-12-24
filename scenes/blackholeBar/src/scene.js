import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gradedIndex} from '../../../js/presets/index.js';
import {tumbler} from '../../shared/bar/bar.js';
import {cocktailBar} from '../../shared/bar/cocktailBar.js';

const companion = knob('companion', {
    label: 'Second mass',
    min: 0,
    max: 0.11,
    step: 0.001,
    value: 0.034,
});

// Use the Majumdar–Papapetrou form n = (1 + m₁V₁ + m₂V₂)² with short-range
// potentials. Their overlap bends a ray according to both masses at once.
// Each center is within 0.42 of the origin, so both fields reach zero
// by the sphere's surface. The tumblers lie entirely outside it.
const lens = solid('lens', {
    at: [0, 1.89, 2.54],
    shape: lib.ball({radius: 1.35}),
    material: gradedIndex({
        ior: glsl`pow(1.0 + 0.051*potential(q - vec3(0.32, 0.13, 0), 0.93)
            + ${companion}*potential(q + vec3(0.38, 0.17, 0), 0.93), 2.0)`,
    }),
});

export default scene({
    ...cocktailBar,
    objects: [
        lens,
        tumbler('negroni', 1.12, 0, {level: 0.51, absorb: [0.17, 1.82, 3.1], ior: 1.36}),
        tumbler('secondDrink', -1.33, -1.23, {level: 0.43, absorb: [0.13, 1.22, 3.1], ior: 1.36}),
    ],
});
