import {scene, solid, lib, varieties, knob, absorbFor} from '../../../js/scenegen/index.js';
import {glass, matte, sphereLight} from '../../../js/presets/index.js';

const gyroidScale = knob('gyroidScale', {label: 'Gyroid scale', min: 0.2, max: 1, step: 0.001, value: 1/3.15});
const thickness = knob('thickness', {label: 'Thickness', min: 0.01, max: 0.055, step: 0.001, value: 0.024});

// Form the glass wall first, then cut it with the sphere to leave the channels open.
const gyroid = varieties.gyroid().scale(gyroidScale);

export default scene({
    objects: [
        solid('gyroid', {
            shape: gyroid.shell(thickness).intersect(lib.ball({radius: 2}), {blend: 0.018}),
            material: glass({ior: 1.48, absorb: absorbFor([0.19, 0.77, 0.89], 1)}),
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-4, 6, 3], radius: 2, power: 9}),
        sphereLight({name: 'rim', at: [4, 3, -4], radius: 1.5, power: 12, color: [1, 0.79, 0.52]}),
    ],

    environment: solid('floor', {
        at: [0, -2, 0],
        shape: lib.halfSpace({normal: [0, 1, 0]}),
        material: matte({diffuse: [0.055, 0.083, 0.12]}),
    }),

    sky: {type: 'gradient', top: [0.94, 0.98, 1], bottom: [0.03, 0.08, 0.16]},
    march: {epsilon: 0.00025},
});
