//=====================================================================
// BREATHE — an iterated fold-and-rotate fractal (after Connor Bell),
// with a hollow carved out of the middle.
//
// `breath` sweeps [0, 1] through the spatial rotation wave (0.5 is the
// original still pose). Lit by a soft gradient sky and one warm key light.
//=====================================================================

import {scene, object, lib, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss} from '../../../js/presets/index.js';


const breath = knob('breath', {label: 'Breathing Phase', min: 0.0, max: 1.0, step: 0.001, value: 0.5});


export default scene({
    objects: [
        object('form', {
            at:       [0.0, 0.0, 0.0],
            shape:    lib.breathe({time: breath}),
            material: gloss({diffuse: [0.85, 0.62, 0.52], gloss: 0.15, roughness: 0.09}),
        }),
    ],

    lights: [
        sphereLight({at: [-1.5, 1.5, -0.8], radius: 0.6, color: [1.0, 0.85, 0.7], power: 20}),
    ],

    sky: {type: 'gradient', top: [0.50, 0.70, 1.00], bottom: [0.16, 0.20, 0.28]},
});
