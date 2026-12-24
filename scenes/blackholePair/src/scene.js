import {scene, solid} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';
import {sphere, center, crystal, foot, study} from '../../shared/optics/paperweight.js';
import {chart, engraving} from '../../shared/optics/chart.js';

export default scene({
    glsl: [engraving],
    objects: [
        foot('leftBase', -1.15),
        foot('rightBase', 1.15),
        solid('glass', {at: center(-1.15), shape: sphere, material: glass({ior: 1.5})}),
        solid('paperweight', {at: center(1.15), shape: sphere, material: crystal}),
    ],
    environment: study(3.8, 0.7, chart),
    march: {epsilon: 0.0001, maxSteps: 550},
});
