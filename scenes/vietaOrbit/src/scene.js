import {scene, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {pointCloudDistance} from '../../../js/presets/index.js';
import {studio, enamel, gold} from '../../shared/studies/characterStudy.js';

// Start on the compact component. Each Vieta involution replaces one
// coordinate by the other root of the Markoff equation in that coordinate.
const seed = [1.84, 0.57, 1.04];
const [x, y, z] = seed;
const level = x*x + y*y + z*z - x*y*z;
const depth = knob('orbitDepth', {
    label: 'Word length',
    type: 'int',
    min: 0,
    max: 7,
    value: 7,
});
const radius = knob('spotRadius', {
    label: 'Inlay radius',
    min: 0.02,
    max: 0.18,
    step: 0.002,
    value: 0.073,
});

// Breadth first, skipping immediate reversals. Store the points once in
// the shader and search only when shading a hit, never during marching.
const orbit = [{point: seed, last: -1}];
for(let i = 0; i < 3*2**(depth.max - 1) - 2; i++){
    const {point, last} = orbit[i];
    for(let j = 0; j < 3; j++){
        if(j === last) continue;
        const next = [...point];
        next[j] = point[(j + 1) % 3]*point[(j + 2) % 3] - point[j];
        orbit.push({point: next, last: j});
    }
}
const orbitDistance = pointCloudDistance('orbitDistance', orbit.map(entry => entry.point), {
    count: glsl`3*(1 << ${depth}) - 2`,
});

const paint = enamel(glsl`mix(vec3(0.008, 0.025, 0.11), vec3(0.018, 0.29, 0.37), 0.5 + 0.25*q.y)`)
    .where(glsl`${orbitDistance}(q) < ${radius}`, gold)
    .where(glsl`distance(q, ${seed}) < 1.6*${radius}`, enamel([0.95, 0.09, 0.03]));

export default scene({
    objects: [
        surface('orbit', {
            shape: varieties.markoff({level}),
            // For k < 4 there are no points on the boundary of this cube.
            clip: lib.box({halfSize: [2, 2, 2]}),
            rotate: {axis: [0, 1, 0], angle: -27},
            front: paint,
            back: paint,
        }),
    ],
    ...studio(),
});
