import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {agate, glass, studio} from '../../../js/presets/index.js';

const frost = knob('frostAmount', {
    label: 'Frost',
    min: 0,
    max: 0.8,
    value: 0.54,
});
const bands = knob('frostBands', {
    label: 'Bands',
    min: 2,
    max: 16,
    value: 5,
});
const bandColor = agate({bands, scale: 2.4}).surface.diffuse;

// The pale bands scatter reflections. The glass tint stays uniform.
const roughness = glsl`${frost} * smoothstep(0.42, 0.55, (${bandColor}).r)`;
const crystal = {ior: 1.48, tint: [0.18, 0.77, 0.91], depth: 1.4};
const shape = lib.ball({radius: 1});

export default scene({
    objects: [
        solid('clear', {
            at: [-1.1, 1, 0],
            shape,
            material: glass(crystal),
        }),
        solid('etched', {
            at: [1.1, 1, 0],
            shape,
            material: glass({...crystal, roughness}),
        }),
    ],
    environment: studio({color: [0.34, 0.3, 0.26]}),
});
