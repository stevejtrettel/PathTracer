import {scene, solid, shapes, knob, lib, trace, glsl} from '../../../js/scenegen/index.js';
import {
    gloss, metal, metals, marble, sphereLight, quadLight,
} from '../../../js/presets/index.js';
import source from './carpet.glsl?raw';

const {carpet} = shapes(source);
const order = knob('order', {
    label: 'Mirror order',
    type: 'int',
    min: 2,
    max: 10,
    value: 2,
});
const steps = knob('steps', {
    label: 'Reflections',
    type: 'int',
    min: 0,
    max: 75,
    value: 36,
});
const width = knob('width', {
    label: 'Porcelain thickness',
    min: 0.002,
    max: 0.035,
    step: 0.0005,
    value: 0.004,
});
const power = knob('power', {
    label: 'Lamp power',
    min: 0,
    max: 1200,
    value: 1150,
});

// Turn a fivefold axis upright and seat the lowest opening on the collar.
const phi = (1 + Math.sqrt(5)) / 2;
const vertexDotCorner = (1 + phi) / Math.sqrt(3 * (1 + phi * phi));
const faceDotCorner = Math.sqrt(5) / 3;

// Match the cap height in carpet.glsl as the mirror angle changes.
const angle = glsl`PI/float(${order})`;
const sin2 = glsl`${1 - faceDotCorner}/(1.0 + cos(${angle}))`;
const cap = glsl`${vertexDotCorner}/sqrt(1.0 - ${sin2})`;
const rim = glsl`sqrt(1.0 - (${cap})*(${cap}))`;
const center = [0, glsl`0.296 + ${cap} + ${width}`, 0];
const brass = metal({specular: metals.brass, roughness: 0.24});

export default scene({
    objects: [
        solid('shade', {
            at: center,
            shape: carpet({order, steps, width}),
            rotate: {axis: [1, 0, 0], angle: Math.atan(phi)*180/Math.PI},
            material: gloss({diffuse: [0.91, 0.79, 0.6], roughness: 0.31}),
        }),
        solid('foot', {
            at: [0, 0.1, 0],
            shape: lib.cylinder({radius: 0.62, halfHeight: 0.1, rounding: 0.035}),
            material: gloss({diffuse: [0.023, 0.024, 0.029], roughness: 0.2}),
        }),
        solid('collar', {
            at: [0, 0.248, 0],
            shape: lib.torus({ringRadius: rim, tubeRadius: 0.048}).rotateX(90),
            material: brass,
        }),
    ],
    environment: trace.halfSpace('stone', {
        normal: [0, 1, 0],
        material: marble({scale: 0.8, width: 0.015, roughness: 0.47}),
    }),
    lights: [
        quadLight({
            name: 'window',
            at: [2, 2.7, 3],
            u: [1.2, 0, -0.8],
            v: [0, 1, -0.5],
            power: 0.47,
        }),
        sphereLight({name: 'lamp', at: center, radius: 0.032, power, color: [1, 0.53, 0.19]}),
        quadLight({
            name: 'moon',
            at: [-3, 4, -1],
            u: [0.9, 0.7, 0],
            v: [0, 0, 1.5],
            power: 0.62,
            color: [0.44, 0.65, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.042, 0.052, 0.082], bottom: [0.004, 0.006, 0.01]},
    march: {epsilon: 0.000045, maxSteps: 360},
});
