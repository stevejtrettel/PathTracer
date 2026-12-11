//=====================================================================
// PENCIL — the equation is yours to play with.
//
// Two varieties written IN THIS FILE as equations (docs/varieties.md §2):
//
//   hesse    the Hesse pencil of cubics,
//            x³ + y³ + z³ − 3a·xyz. The knob `a` is a COEFFICIENT OF THE
//            EQUATION: dragging it changes WHICH SURFACE this is, not
//            where it sits. At a = 1 the cubic degenerates — it factors
//            into a plane times a quadric — and the geometry pinches
//            through its singular member live.
//   chmutov  the Chmutov quartic, a sum of Chebyshev polynomials written
//            out as a plain polynomial.
//
// Both are SOLIDS (the {s < 0} region) confined to balls. hesse's clip is
// HARD (blend 0), chmutov's soft — the two clip flavors side by side.
//=====================================================================

import {scene, object, lib, knob, variety} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss} from '../../../js/presets/index.js';


//the pencil parameter — a number INSIDE the equation. 1.0 is the singular member.
const a = knob('a', {label: 'Pencil Parameter', min: 0.0, max: 2.0, step: 0.005, value: 0.8});

//the Chmutov quartic: T4(x) + T4(y) + T4(z) + 1 = 0, where T4(t) = 8t^4 - 8t^2 + 1
//is the fourth Chebyshev polynomial, written out
const CHMUTOV = '8*x^4 - 8*x^2 + 8*y^4 - 8*y^2 + 8*z^4 - 8*z^2 + 4';


export default scene({
    objects: [

        object('hesse', {
            at:    [-2.2, 1.9, -1.0],
            shape: variety('x^3 + y^3 + z^3 - 3*a*x*y*z', {params: {a}})
                .clip(lib.sphere({radius: 1.8})),
            material: gloss({diffuse: [0.75, 0.33, 0.24], gloss: 0.06, roughness: 0.09}),
        }),

        object('chmutov', {
            at:    [2.2, 1.9, -1.0],
            shape: variety(CHMUTOV)
                .clip(lib.sphere({radius: 1.8}), {blend: 0.06}),
            material: gloss({diffuse: [0.3, 0.42, 0.58], gloss: 0.06, roughness: 0.09}),
        }),
    ],

    lights: [
        sphereLight({
            name: 'lamp',
            at: [-4.0, 8.5, 5.0], radius: 1.4,
            color: [1.0, 0.95, 0.88],
            power: knob('lampPower', {label: 'Lamp Power', min: 0, max: 90, step: 0.5, value: 30}),
        }),
    ],

    environment: room({
        center: [0.0, 6.0, 0.0], half: [10.0, 6.0, 10.0],
        knobs: {roomLight: {max: 3, value: 1.0}},
    }),
});
