import {scene, solid, lib, knob, shapes, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, gloss} from '../../../js/presets/index.js';
import source from './breathe.glsl?raw';

const {breathe} = shapes(source);
const breath = knob('breath', {label: 'Breathing Phase', min: 0.0, max: 1.0, step: 0.001, value: 0.5});

const hollow = lib.ball({radius: 0.4}).scale([1, 1, 4/3]);
const form = breathe({time: breath})
    .subtract(hollow, {blend: 0.1})
    .modify(glsl`0.6 * d`)  // Shorten the march step for the spatial twist.
    .scale(0.3)
    .rotate([1, 0, 0], 0.75 * 180/Math.PI)
    .translate([0, -0.12, 0]);

export default scene({
    objects: [
        solid('form', {
            shape: form,
            material: gloss({diffuse: [0.85, 0.62, 0.52], gloss: 0.15, roughness: 0.09}),
        }),
    ],

    lights: [
        sphereLight({at: [-1.5, 1.5, -0.8], radius: 0.6, color: [1.0, 0.85, 0.7], power: 20}),
    ],

    sky: {type: 'gradient', top: [0.50, 0.70, 1.00], bottom: [0.16, 0.20, 0.28]},
});
