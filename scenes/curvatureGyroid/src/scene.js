import {scene, surface, varieties, lib, knob} from '../../../js/scenegen/index.js';
import {glaze, enamel} from '../../shared/studies/curvatureGlaze.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';

// A nonzero level of the trigonometric gyroid field.
const level = knob('level', {label: 'Level', min: -1.3, max: 1.3, value: 1.22});

export default scene({
    glsl: [enamel],
    objects: [
        surface('gyroid', {
            shape: varieties.gyroid({level}).scale(0.34),
            clip: lib.ball({radius: 1.54}),
            front: glaze, back: glaze,
        }),
    ],
    environment: glassStudio({glow: [0.19, 0.11, 0.07], center: [-2, 0]}),
    march: {epsilon: 0.00003, maxSteps: 480},
});
