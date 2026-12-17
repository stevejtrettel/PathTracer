// Enneper's surface inside a glass marble. The crop leaves a thin
// layer of glass all the way around the two-sided sheet.
import {scene, solid, surface, lib, knob, absorbFor, glsl} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass, gloss} from '../../../js/presets/index.js';


const veilScale  = knob('veilScale', {label: 'Veil Scale', min: 1/6.0, max: 2.0, step: 0.001, value: 1/2.2});
const frontColor = knob('frontColor', {type: 'color', label: 'Veil Front', value: [0.85, 0.28, 0.22]});
const backColor  = knob('backColor',  {type: 'color', label: 'Veil Back',  value: [0.90, 0.82, 0.30]});
const veilGloss  = knob('veilGloss', {label: 'Veil Sheen', min: 0, max: 1, step: 0.01, value: 0.3});


// The algebraic field used in the original view had the opposite
// orientation near the centre. Keep the red side facing down.
const red = gloss({diffuse: frontColor, gloss: veilGloss, roughness: 0.04});
const yellow = gloss({diffuse: backColor, gloss: veilGloss, roughness: 0.04});
const reverse = glsl`reverseData`;

export default scene({
    objects: [

        surface('veil', {
            at:    [0.0, 1.5, 0.0],
            shape: lib.enneper({size: veilScale}),
            clip:  lib.ball({radius: 1.15}),
            front: yellow.where(reverse, red),
            back: red.where(reverse, yellow),
        }),

        solid('marble', {
            at:    [0.0, 1.5, 0.0],
            shape: lib.ball({radius: 1.25}),
            material: glass({absorb: absorbFor([0.78, 0.86, 0.95], 2.5), ior: 1.5}),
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
