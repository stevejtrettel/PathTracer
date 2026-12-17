import {scene, solid, lib, knob, absorbFor} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

// The right-angled hyperbolic dodecahedron in the ball model of H^3, held in a
// glass ball. Each face is part of a sphere that meets the unit sphere at a right
// angle, and the glass ball is the boundary of the hyperbolic space.

// The faces reach in to |p| = 0.3836 and the vertices reach out to |p| = 0.5393.
// A core much larger than 0.35 leaves only slivers at the vertices.
const coreRadius = knob('coreRadius', {
    label: 'Hollow Core',
    min: 0,
    max: 0.35,
    step: 0.01,
    value: 0,
});

const AT = [0, 2.6, 0];
// The model has unit radius.
const SCALE = [2.5, 2.5, 2.5];

export default scene({
    objects: [
        // A nested object is listed before the one that holds it.
        solid('core', {
            at: AT,
            scale: SCALE,
            nestedIn: 'marble',
            shape: lib.hypDod({rCent: coreRadius}),
            // Red-brown after one unit of glass.
            material: glass({absorb: absorbFor([0.69, 0.35, 0.33], 1), ior: 2.5}),
        }),
        solid('marble', {
            at: AT,
            scale: SCALE,
            shape: lib.ball({radius: 1}),
            material: glass({absorb: [0.06, 0.01, 0.04], ior: 1.5}),
        }),
    ],
    lights: [
        sphereLight({name: 'key', at: [-8, 9, 6], radius: 2, power: 220}),
    ],
    environment: room({
        center: [0, 5.75, -5],
        half: [20, 8.25, 15],
        knobs: {roomLight: {value: 0.5}},
    }),
});
