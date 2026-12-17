import {scene, solid, shapes, lib} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio, metal, metals} from '../../../js/presets/index.js';
import source from './mirrors.glsl?raw';

const {neighbours, cell, seams} = shapes(source);
const radius = 1/Math.cos(Math.PI/5);
const brass = roughness => metal({specular: metals.brass, roughness, gloss: 0.7});

export default scene({
    objects: [
        solid('mirror', {
            shape: lib.ball({radius}),
            material: gloss({diffuse: [0.012, 0.137, 0.17], gloss: 0.08, roughness: 0.24}),
        }),
        solid('copies', {
            shape: neighbours({radius}),
            material: gloss({diffuse: [0.36, 0.62, 0.68], gloss: 0.1, roughness: 0.25}),
        }),
        solid('cube', {
            shape: cell({}),
            material: brass(0.27),
        }),
        solid('circles', {
            shape: seams({radius}),
            material: brass(0.24),
        }),
    ],
    environment: portraitStudio({size: 3, color: [0.012, 0.019, 0.032], key: 7, rim: 20, fill: 2}),
    march: {epsilon: 0.00008, normalEpsilon: 0.0001, maxSteps: 300},
});
