import {scene, solid, variety, knob, glsl} from '../../../js/scenegen/index.js';
import {glaze, enamel} from '../../shared/studies/curvatureGlaze.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

const strength = knob('strength', {
    label: 'Bulges',
    min: 0,
    max: 1.25,
    value: 1,
});

// Blend two rings with tilted centerlines, then swell the outer shoulders.
const left = '((sqrt((x+0.79)^2 + y^2 + 0.0001) - 0.81)^2 + (z-0.38*y)^2)';
const right = '((sqrt((x-0.79)^2 + y^2 + 0.0001) - 0.81)^2 + (z+0.38*y)^2)';
const ring = variety(`
    (${left} + ${right} - sqrt((${left} - ${right})^2 + 0.0225))/2
    - 0.079 - b*(0.35*exp(-5*((x+1.34)^2 + (y-0.34)^2 + (z-0.43)^2))
                + 0.28*exp(-6*((x-1.24)^2 + (y+0.58)^2 + (z-0.42)^2)))
`, {params: {b: strength}});

export default scene({
    glsl: [enamel],
    objects: [
        solid('ring', {
            shape: ring,
            bound: glsl`length(q) - 2.4`,
            material: glaze,
        }),
    ],
    environment: glassStudio({glow: [0.19, 0.11, 0.07], center: [-2, 0]}),
    march: {epsilon: 0.00003, maxSteps: 480},
});
