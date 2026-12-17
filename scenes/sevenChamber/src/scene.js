import {scene, solid, shapes} from '../../../js/scenegen/index.js';
import {diagonal, studio, stone, radius} from '../../shared/mirrors/studio.js';
import source from './chamber.glsl?raw';

const {sphericalChamber} = shapes(source);

export default scene({
    objects: [
        solid('chamber', {
            shape: sphericalChamber({radius}),
            material: stone,
        }),
    ].map(diagonal),
    environment: studio(),
    march: {epsilon: 0.000012, normalEpsilon: 0.000024, maxSteps: 480},
});
