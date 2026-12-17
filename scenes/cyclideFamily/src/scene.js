// Same focal ellipse, three offsets. The moving middle example
// pinches at mu = c and again at mu = a.
import {scene, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

const c = 0.4;
const offset = knob('middleOffset', {
    label: 'Middle offset',
    min: 0.1,
    max: 1.5,
    step: 0.01,
    value: 0.22,
});
const ivory = gloss({diffuse: [0.86, 0.69, 0.46], gloss: 0.1, roughness: 0.17});

// Slice along the plane containing both singular points of the spindle.
const slice = knob('spindleCut', {
    label: 'Spindle cut',
    min: -0.5,
    max: 1.1,
    step: 0.01,
    value: 0,
});
const windowPlane = lib.halfSpace({normal: [0, 1, 0]}).translate([0, slice, 0]);

function sample(name, x, mu, diffuse, clip = null){
    // Fit the outside x extrema, -1-c-mu and 1+abs(c-mu), to [-1,1].
    const span = glsl`(1.0 + max(${c}, ${mu}))`;
    const shift = glsl`min(${c}, ${mu})/${span}`;
    const params = {a: glsl`1.0/${span}`, c: glsl`${c}/${span}`, mu: glsl`${mu}/${span}`};
    return surface(name, {
        at: [glsl`${x} + ${shift}`, 0, 0],
        rotate: {axis: [1, 0, 0], angle: 48},
        clip,
        shape: varieties.dupinCyclide({params}),
        bound: glsl`length(q) - 1.4`,
        front: gloss({diffuse, gloss: 0.12, roughness: 0.15}),
        back: ivory,
    });
}

export default scene({
    objects: [
        sample('ring', -2.25, 0.55, [0.018, 0.34, 0.38]),
        sample('horn', 0, offset, [0.63, 0.13, 0.07]),
        sample('spindle', 2.25, 1.32, [0.19, 0.11, 0.36], windowPlane),
    ],
    lights: [
        sphereLight({name: 'key', at: [-3, 5, 4], radius: 2.6, power: 5, color: [1, 0.91, 0.78]}),
        sphereLight({name: 'rim', at: [2, 4.5, -3], radius: 2, power: 8, color: [0.6, 0.81, 1]}),
        sphereLight({name: 'fill', at: [4, -4, 3], radius: 2.1, power: 2.5}),
    ],
    sky: {type: 'gradient', top: [0.2, 0.27, 0.37], bottom: [0.019, 0.029, 0.055]},
    march: {epsilon: 0.00004, maxSteps: 550},
});
