//=====================================================================
// GYROID — a glass triply-periodic minimal surface (sin x cos y +
// sin y cos z + sin z cos x = 0), shelled and clipped to a rounded cube.
//
// Light refracting through the interwoven glass channels casts lacy
// caustics across the studio floor. `gyroidScale` sets the size of
// each cell inside the cube; `thickness` controls the glass wall gauge.
//=====================================================================

import {scene, solid, lib, variety, varieties, knob, absorbFor} from '../../../js/scenegen/index.js';
import {room, sphereLight, glass} from '../../../js/presets/index.js';


const gyroidScale = knob('gyroidScale', {label: 'Gyroid Scale', min: 1/6.0, max: 1.0, step: 0.001, value: 0.3125});
const thickness   = knob('thickness',   {label: 'Thickness',    min: 0.01, max: 0.2, step: 0.005, value: 0.06});
const ior         = knob('ior',         {label: 'IOR',          min: 1.0,  max: 2.2, step: 0.01,  value: 1.5});


export default scene({
    objects: [
        solid('gyroid', {
            at:    [0.0, 1.75, 0.0],
            shape: variety(varieties.gyroid)
                .scale(gyroidScale)
                .shell({inward: thickness, outward: thickness})
                .intersect(lib.box({halfSize: [1.5, 1.5, 1.5]}).round(0.08), {blend: 0.06}),
            material: glass({absorb: absorbFor([0.82, 0.94, 0.92], 1.5), ior}),
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-7.0, 9.0, 5.0], radius: 1.4, color: [1.0, 0.96, 0.90], power: 180}),
    ],

    environment: room({
        center: [0.0, 6.5, -2.0], half: [14.0, 6.5, 16.0],
        knobs: {roomLight: {value: 0.4}},
    }),
});
