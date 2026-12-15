// December 27, 2020 · f430bcfb. The order-four permutohedron has
// six square and eight hexagonal faces. Turn it between two strip lights.
import {scene, solid, knob} from '../../../js/scenegen/index.js';
import {polyhedron, glass, quadLight, sphereLight} from '../../../js/presets/index.js';

// The face field is a maximum of support planes. A constant offset
// would keep the edges sharp. Add the Wythoff edge tubes explicitly.
const edges = knob('edgeRadius', {label: 'Edge radius', min: 0, max: 0.04, step: 0.001, value: 0.009});

export default scene({
    objects: [
        solid('diamond', {
            shape: polyhedron('truncatedOctahedron', {edges}),
            rotate: {axis: [1, 2, -1], angle: knob('turn', {min: 0, max: 360, step: 1, value: 43})},
            material: glass({absorb: [0,0,0], ior: 2.43}),
        }),
    ],
    lights: [
        quadLight({name: 'left', at: [-3, 0, 1], u: [0, 2, 0], v: [0, 0, 0.16], power: 6}),
        quadLight({name: 'right', at: [3, 0, -1], u: [0, 2, 0], v: [0, 0, 0.16],
            color: [1, 0.76, 0.52], power: 12}),
        quadLight({name: 'crown', at: [0, 3, 1], u: [1.8, 0, 0], v: [0, 0, 0.5],
            color: [0.78, 0.91, 1], power: 4}),
        quadLight({name: 'bounce', at: [0, -2, 1], u: [1.5, 0, 0], v: [0, 0, 1],
            color: [1, 0.86, 0.73], power: 1.4}),
        sphereLight({name: 'pin', at: [0, 3, -2], radius: 0.45, power: 22}),
    ],
    sky: {type: 'gradient', top: [0.17, 0.235, 0.34], bottom: [0.004, 0.009, 0.025]},
    march: {epsilon: 0.00006},
});
