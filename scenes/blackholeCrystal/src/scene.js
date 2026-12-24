import {scene, solid} from '../../../js/scenegen/index.js';
import {sphere, center, crystal, foot, study} from '../../shared/optics/paperweight.js';

export default scene({
    objects: [
        foot('base', 0),
        solid('paperweight', {
            at: center(0),
            shape: sphere,
            material: crystal,
        }),
    ],
    environment: study(3.4, 0.42),
    march: {epsilon: 0.0001, maxSteps: 550},
});
