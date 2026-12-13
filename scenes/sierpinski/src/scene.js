import {scene, solid, shapes, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss} from '../../../js/presets/index.js';
import source from './corners.glsl?raw';

const {corners} = shapes(source);
const depth = knob('depth', {label: 'Subdivisions', type: 'int', min: 0, max: 8, value: 4});
const turn = knob('turn', {label: 'Turn per level (°)', min: 0, max: 25, step: 0.5, value: 0});
const octahedron = knob('octahedron', {label: 'Octahedron', type: 'bool', value: false});

export default scene({
    objects: [
        solid('gasket', {
            shape: corners({octahedron, depth, turn}),
            material: gloss({diffuse: [0.86, 0.42, 0.17], gloss: 0.13, roughness: 0.22}),
        }),
    ],
    sky: {type: 'gradient', top: [0.14, 0.21, 0.29], bottom: [0.012, 0.025, 0.05]},
    lights: [
        sphereLight({name: 'key', at: [0, 4, 4], radius: 2, power: 4, color: [1, 0.94, 0.8]}),
        sphereLight({name: 'rim', at: [4, 2, -2], radius: 1.6, power: 6, color: [1, 0.68, 0.35]}),
        sphereLight({name: 'fill', at: [3, -4, 0], radius: 2, power: 4, color: [0.4, 0.78, 1]}),
    ],
    march: {epsilon: 0.00008},
});
