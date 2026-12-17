// A custom cut stays with its scene. The same ring, wound in opposite hands.
import {scene, solid, lib, trace, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, slate, sphereLight} from '../../../js/presets/index.js';
import rope from './rope.glsl?raw';

const ribs = knob('ribs', {
    type: 'int',
    label: 'Ribs',
    min: 2,
    max: 24,
    step: 1,
    value: 9,
});
const twist = knob('twist', {
    type: 'int',
    label: 'Advance per turn',
    min: 0,
    max: 48,
    step: 1,
    value: 24,
});
const depth = knob('grooveDepth', {
    label: 'Cut depth',
    min: 0,
    max: 0.065,
    step: 0.001,
    value: 0.034,
});

function ring(hand){
    const R = 0.49;
    return lib.torus({ringRadius: R, tubeRadius: 0.195})
        .modify(glsl`ropeCut(q, d, ${R}, ${ribs}, ${hand > 0 ? twist : glsl`-${twist}`}, ${depth})`);
}

export default scene({
    glsl: [rope],
    objects: [
        solid('ivory', {
            shape: ring(1),
            at: [-0.72, 0.1, 0.196],
            material: gloss({diffuse: [0.82, 0.73, 0.58], roughness: 0.14}),
        }),
        solid('bronze', {
            shape: ring(-1),
            at: [0.72, -0.1, 0.196],
            material: metal({specular: metals.bronze, roughness: 0.225}),
        }),
    ],
    environment: trace.halfSpace('table', {normal: [0, 0, 1], material: slate()}),
    lights: [
        sphereLight({name: 'key', at: [-3, 2, 3], radius: 1.25, power: 6, color: [1, 0.93, 0.83]}),
        sphereLight({name: 'fill', at: [3, -2, 2], radius: 1, power: 3, color: [0.75, 0.88, 1]}),
    ],
    sky: {type: 'gradient', top: [0.48, 0.58, 0.72], bottom: [0.12, 0.10, 0.09]},
    march: {epsilon: 0.00006},
});
