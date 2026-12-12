//=====================================================================
// VARIETY-TANGLE — a custom equation living in its own .glsl file.
//
// The defining function is NOT in this file and NOT in the catalogue: it
// is src/tangle.glsl, standard float GLSL in the scene folder, imported
// raw and read with formulas(). The generator translates it into GLSL that
// gives the value and the gradient together. Compare variety-pencil, where
// the equations are written in the scene file itself.
//
// The tangle cube is a closed surface, so it is drawn as a SOLID — glass,
// with the {s < 0} interior refracting and absorbing. `c` is the
// equation's constant term, live on a knob.
//=====================================================================

import {scene, solid, lib, knob, absorbFor, variety, formulas} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';

import TANGLE from './tangle.glsl?raw';

const {tangle} = formulas(TANGLE);


//the constant term of the equation — 11.8 is the classic tangle
const c = knob('c', {label: 'Tangle', min: 8.0, max: 14.0, step: 0.01, value: 11.8});

const tangleScale = knob('tangleScale', {label: 'Scale', min: 0.4, max: 1/0.6, step: 0.001, value: 1/1.2});


export default scene({
    objects: [

        solid('tangle', {
            at:    [0.0, 1.9, -0.5],
            shape: variety(tangle, {params: {c}})
                .scale(tangleScale)
                .intersect(lib.ball({radius: 1.9}), {blend: 0.05}),
            material: glass({absorb: absorbFor([0.72, 0.9, 0.8], 1.2), ior: 1.5}),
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
