import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {glass} from '../../../js/presets/index.js';
import {diagonal} from '../../shared/mirrors/studio.js';
import nested from '../../shared/mirrors/nested.glsl?raw';

const {wholeShells} = shapes(nested + `
float wholeShellsDistance(vec3 p, int generations, float wall){
    float outside = length(p) - (1. + sqrt(0.5));
    if(outside > 0.) return outside - 0.5*wall;
    return nestedMirrors(p, generations) - 0.5*wall;
}
`);

const generations = knob('generations', {
    label: 'Generations',
    type: 'int',
    min: 0,
    max: 12,
    value: 7,
});
const wall = knob('wall', {
    label: 'Glass thickness',
    min: 0.0002,
    max: 0.004,
    step: 0.0001,
    value: 0.0006,
});
const ior = knob('ior', {
    label: 'Index of refraction',
    min: 1,
    max: 1.5,
    step: 0.001,
    value: 1.004,
});

export default scene({
    objects: [
        solid('shells', {
            shape: wholeShells({generations, wall}),
            material: glass({ior, absorb: [205, 62, 0]}),
        }),
    ].map(diagonal),
    sky: {type: 'gradient', top: [1.45, 1.32, 1.1], bottom: [0.72, 0.82, 0.89]},
    march: {epsilon: 0.000009, normalEpsilon: 0.000018, maxSteps: 700},
});
