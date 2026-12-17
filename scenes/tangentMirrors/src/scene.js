import {scene, solid, shapes} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';
import {diagonal, studio, gold} from '../../shared/mirrors/studio.js';
import source from './tangent.glsl?raw';

const {tangentGlass, tangentContacts} = shapes(source);

export default scene({
    objects: [
        solid('mirrors', {
            shape: tangentGlass({}),
            material: glass({ior: 1.21, absorb: [12, 2, 1]}),
        }),
        solid('contacts', {
            shape: tangentContacts({}),
            material: gold,
        }),
    ].map(diagonal),
    environment: studio(),
    march: {epsilon: 0.000025, normalEpsilon: 0.00005, maxSteps: 650},
});
