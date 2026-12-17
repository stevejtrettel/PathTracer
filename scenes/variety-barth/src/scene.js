import {scene, surface, lib, knob, varieties} from '../../../js/scenegen/index.js';
import {room, sphereLight, gloss} from '../../../js/presets/index.js';

// The Barth sextic, a degree 6 surface with 65 nodes and icosahedral symmetry.
// It is drawn as a thin sheet with a different colour on each side, clipped to a ball.

// How much of the sextic fits inside the ball.
const varScale = knob('varScale', {
    label: 'Variety Scale',
    min: 0.2,
    max: 1/0.3,
    step: 0.001,
    value: 1/1.1,
});

const frontColor = knob('frontColor', {type: 'color', label: 'Front Face', value: [0.85, 0.28, 0.22]});
const backColor = knob('backColor', {type: 'color', label: 'Back Face', value: [0.9, 0.82, 0.3]});
const sheetGloss = knob('sheetGloss', {
    label: 'Sheen',
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.3,
});

export default scene({
    objects: [
        surface('barth', {
            at: [0, 1.9, -1.2],
            shape: varieties.barthSextic({view: 'affine'}).scale(varScale),
            clip: lib.ball({radius: 1.9}),
            front: gloss({diffuse: frontColor, gloss: sheetGloss, roughness: 0.04}),
            back: gloss({diffuse: backColor, gloss: sheetGloss, roughness: 0.04}),
        }),
    ],
    lights: [
        sphereLight({
            name: 'light',
            at: [-7, 4, 2],
            radius: 1.5,
            color: [0.9, 0.9, 0.9],
            power: 100,
        }),
    ],
    environment: room({
        center: [-5.75, 6.5, -5],
        half: [14.25, 7.5, 15],
        knobs: {roomLight: {max: 2, value: 0.6}},
    }),
});
