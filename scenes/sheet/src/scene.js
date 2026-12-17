import {opticalGrid} from '../../opticalGrid.js';
import {scene, solid, surface, lib, knob, material, absorbFor} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';

// A bubble with no interior beside a solid glass ball, against a grid. The
// bubble tints the grid without bending it. The ball bends and darkens it.
const frontTint = knob('frontTint', {type: 'color', label: 'Sheet Front', value: [1, 0.72, 0.42]});
const backTint = knob('backTint', {type: 'color', label: 'Sheet Back', value: [0.42, 0.72, 1]});
const sheetGloss = knob('sheetGloss', {
    label: 'Sheet Sheen',
    min: 0,
    max: 0.5,
    step: 0.005,
    value: 0.06,
});
const ballIOR = knob('ballIOR', {
    label: 'Ball IOR',
    min: 1,
    max: 2.4,
    step: 0.01,
    value: 1.5,
});

// One face of the sheet. Light crosses unbent and picks up the tint, and the
// gloss adds a sheen.
const sheetFace = (tint) => material({
    diffuse: tint,
    transmit: 1,
    gloss: sheetGloss,
    roughness: 0.0016,
});

export default scene({
    objects: [
        // The front is the side the distance gradient points toward, here the outside.
        surface('bubble', {
            at: [1.6, 1.3, -1.2],
            shape: lib.ball({radius: 1.3}),
            front: sheetFace(frontTint),
            back: sheetFace(backTint),
        }),
        // For comparison, a solid whose interior refracts and absorbs.
        solid('ball', {
            at: [-1.6, 1.3, -1.2],
            shape: lib.ball({radius: 1.3}),
            material: glass({absorb: absorbFor([0.8, 0.88, 0.92], 2), ior: ballIOR}),
        }),
    ],
    environment: opticalGrid,
});
