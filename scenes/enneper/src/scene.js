import {scene, surface, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';

const radius = knob('radius', {label: 'Cut radius', min: 1, max: 5, step: 0.01, value: 1.94});

// Fit a variable piece of the surface inside a fixed spherical crop.
const crop = 1.94;
const enneper = lib.enneper({size: glsl`${crop} / ${radius}`});
const reverse = glsl`reverseData`;
const red = gloss({diffuse: [0.64, 0.021, 0.009], gloss: 0.14, roughness: 0.18});
const ivory = gloss({diffuse: [0.88, 0.78, 0.65], gloss: 0.1, roughness: 0.2});

export default scene({
    objects: [
        surface('enneper', {
            shape: enneper.rotateZ(20),
            clip: lib.ball({radius: crop}),
            rotate: {axis: [1, 0.18, 0], angle: -45},
            front: red.where(reverse, ivory),
            back: ivory.where(reverse, red),
        }),
    ],
    environment: portraitStudio({size: 2, color: [0.048, 0.025, 0.023]}),
    march: {epsilon: 0.00003, maxSteps: 900},
});
