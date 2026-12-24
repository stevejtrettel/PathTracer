import {scene, solid, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';
import source from './linkGlass.glsl?raw';

const {castPage} = shapes(source);

// Cast the page of z² + wⁿ around a metal edge. The warm pool on the
// backdrop is off axis so the glass can refract it into the darker folds.
export function linkGlass(n, {seam, rotate, tint, thickness, glow, center}){
    const width = knob('wall', {
        label: 'Glass half-width in F',
        min: 0.018,
        max: 0.1,
        step: 0.001,
        value: thickness,
    });
    const ior = knob('indexGlass', {
        label: 'Glass index',
        min: 1,
        max: 1.7,
        value: 1.47,
    });
    return scene({
        objects: [
            solid('casting', {
                shape: castPage({n, width}),
                rotate,
                // At |q| >= 3, Re F >= 2(0.8)² - 1 = 0.28.
                bound: glsl`length(q) - 3.0`,
                materials: {
                    seam,
                    crystal: glass({ior, tint, depth: 0.32, roughness: 0.004}),
                },
            }),
        ],
        environment: glassStudio({glow, center}),
        march: {epsilon: 0.00004, maxSteps: 850},
    });
}
