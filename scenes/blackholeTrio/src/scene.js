import {scene, solid, glsl} from '../../../js/scenegen/index.js';
import {glass, gradedIndex} from '../../../js/presets/index.js';
import {sphere, center, crystal, mass, foot, study} from '../../shared/optics/paperweight.js';
import {schwarzschildIndex} from '../../shared/optics/schwarzschild.js';
import {chart, engraving} from '../../shared/optics/chart.js';

// Give both holes the same mass and match all three indices at radius one.
const schwarzschild = gradedIndex({
    ior: glsl`1.5*(${schwarzschildIndex(mass)})/(${schwarzschildIndex(mass, 1)})`,
});

export default scene({
    glsl: [engraving],
    objects: [
        foot('leftBase', -2.3),
        foot('middleBase', 0),
        foot('rightBase', 2.3),
        solid('glass', {
            at: center(-2.3),
            shape: sphere,
            material: glass({ior: 1.5}),
        }),
        solid('extremal', {
            at: center(0),
            shape: sphere,
            material: crystal,
        }),
        solid('uncharged', {
            at: center(2.3),
            shape: sphere,
            material: schwarzschild,
        }),
    ],
    environment: study(3.8, 0.7, chart),
    march: {epsilon: 0.0001, maxSteps: 900},
});
