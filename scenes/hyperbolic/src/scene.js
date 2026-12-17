import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {room, sphereLight, matte} from '../../../js/presets/index.js';

// The parameter n gives the cube an interior angle of 180° - 360°/n.
// At 3 the vertices lie on the unit sphere. Raise n for a compact cube.
// The formula is singular at 4, so the knob stops at 3.9.
const dihedral = knob('dihedral', {
    label: 'Cube n (3 = ideal)',
    min: 2,
    max: 3.9,
    step: 0.01,
    value: 3,
});
const coreRadius = knob('coreRadius', {
    label: 'Hollow Core',
    min: 0,
    max: 0.9,
    step: 0.01,
    value: 0,
});

const chalk = matte({diffuse: [0.78, 0.74, 0.68]});

// The right-angled dodecahedron and the Coxeter cube of hyperbolic space in the ball model.
// Each is the unit ball with its face spheres carved out. A face sphere meets the
// boundary orthogonally (d² = r² + 1), as a hyperbolic plane does in this model.
export default scene({
    objects: [
        solid('dodec', {
            at: [-3, 4.2, 0],
            scale: [3.2, 3.2, 3.2],
            shape: lib.hypDod({rCent: coreRadius}),
            material: chalk,
        }),
        solid('coxcube', {
            at: [3, 4.2, 0],
            scale: [3.2, 3.2, 3.2],
            shape: lib.hypCoxCube({dihedral, rCent: coreRadius}),
            material: chalk,
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [7, 15, 11], radius: 3, power: 155}),
    ],
    environment: room({
        center: [0, 11, 0],
        half: [15, 11, 28],
        knobs: {roomLight: {value: 0.5}},
    }),
});
