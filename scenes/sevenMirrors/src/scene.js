import {scene, solid, shapes} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';
import {diagonal, studio, gold, radius} from '../../shared/mirrors/studio.js';
import source from './mirrors.glsl?raw';

const {mirrorGlass, mirrorRings} = shapes(source);

export default scene({
    objects: [
        solid('mirrors', {
            shape: mirrorGlass({radius}),
            material: glass({ior: 1.24, absorb: [10, 2, 0.7]}),
        }),
        solid('rings', {
            shape: mirrorRings({radius}),
            material: gold,
        }),
    ].map(diagonal),
    environment: studio(),
    march: {epsilon: 0.000014, normalEpsilon: 0.000028, maxSteps: 600},
});
