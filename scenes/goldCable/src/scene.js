import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, quadLight} from '../../../js/presets/index.js';

const wireCount = knob('wires', {
    type: 'int',
    label: 'Strands',
    min: 12,
    max: 60,
    value: 31,
});
const wind = knob('wind', {
    type: 'int',
    label: 'Twists per lap',
    min: -5,
    max: 5,
    value: 3,
});

// Advance one extra position per lap so a single wire visits all 31 positions.
const cable = lib.cabledKnot({
    ringRadius: 0.62,
    orbitRadius: 0.29,
    turns: 2,
    twists: 3,
    bundleRadius: 0.122,
    wires: wireCount,
    advance: glsl`${wind}*${wireCount} + 1`,
    wireRadius: glsl`0.091*sin(PI/float(${wireCount}))`,
});

export default scene({
    objects: [
        solid('trefoil', {
            shape: cable.rotateY(-16).rotateX(69).rotateZ(-9),
            material: metal({specular: [0.95, 0.68, 0.34], roughness: 0.18, gloss: 0.96}),
        }),
    ],
    lights: [
        quadLight({
            name: 'silk', at: [-2, 2, 2], u: [0.86, 0.86, 0], v: [0.64, -0.64, 1.28],
            power: 3, color: [1, 0.95, 0.87],
        }),
        quadLight({
            name: 'edge', at: [2, 0, -1], u: [0.14, 0, 0.28], v: [0, 2, 0],
            power: 6, color: [0.56, 0.8, 1],
        }),
        quadLight({
            name: 'strip', at: [0, -2, 1], u: [2, 0, 0], v: [0, 0.11, 0.22],
            power: 3, color: [1, 0.69, 0.38],
        }),
    ],
    sky: {type: 'gradient', top: [0.07, 0.08, 0.095], bottom: [0.018, 0.028, 0.048]},
    march: {epsilon: 0.000018, normalEpsilon: 0.00004, maxSteps: 1000},
});
