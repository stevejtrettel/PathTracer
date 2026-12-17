import {scene, solid, surface, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {milnor, portraitStudio} from '../../../js/presets/index.js';

// One complete page over the negative real ray, including its binding.
// For u = Re z, Re(z² + wⁿ) >= 2u² - 1 for n >= 2.
// Outside radius 3, u > 0.8, so neither the page nor |F| <= 0.16
// reaches the bounding sphere.
export function milnorPortrait(n, {binding, width, front, rotate, studio, m = 2, height, helpers = []}){
    if (m !== 2 && !(m === 3 && n === 4)) throw new Error("Check the page bound for these exponents");
    const book = milnor(m, n);
    // For (3,4), Re F >= 4u³ - 3u - (1-u²)² > 0.16 once u >= 0.9.
    const bound = m === 2 ? 3 : 4.5;
    const radius = knob('tubeLevel', {
        label: 'Binding |F|', min: 0.015, max: 0.16, step: 0.005, value: width,
    });
    const at = height ? [0, height(radius), 0] : [0, 0, 0];
    return scene({
        glsl: helpers,
        objects: [
            solid('binding', {
                shape: book.binding({radius}), material: binding, at, rotate,
                bound: glsl`length(q) - ${bound}`,
            }),
            surface('page', {
                shape: book.pages({phase: 0.5}), at, rotate,
                clip: lib.ball({radius: bound}),
                front, back: front,
            }),
        ],
        environment: portraitStudio({size: 2, ...studio}),
        march: {epsilon: 0.00005, maxSteps: 740},
    });
}
