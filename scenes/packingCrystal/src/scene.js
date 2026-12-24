import {scene, solid, knob, lib, absorbFor} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

const steps = knob('steps', {label: 'Replacements', type: 'int', min: 0, max: 8, value: 1});
const size = knob('size', {label: 'Packing radius', min: 0.55, max: 0.98, value: 0.8});
const index = knob('index', {label: 'Glass index', min: 1, max: 1.65, value: 1.17});

// Leave a continuous skin of crystal around the outermost bubbles.
const bubbles = lib.soddy({steps, cut: 1, tilt: 0}).scale(size);
export default scene({
    objects: [
        solid('crystal', {
            shape: lib.ball({radius: 1}).subtract(bubbles),
            material: glass({ior: index, absorb: absorbFor([0.14, 0.67, 0.81], 1.3), roughness: 0.002}),
        }),
    ],
    environment: glassStudio({glow: [1.1, 0.4, 0.1], center: [1.5, -1]}),
    march: {epsilon: 0.000015, normalEpsilon: 0.000035, maxSteps: 540},
});
