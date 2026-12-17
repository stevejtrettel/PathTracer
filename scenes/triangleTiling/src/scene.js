// A hyperbolic triangle with angles pi/2, pi/3 and pi/7.
// Each kind of vertex gets its own finish. The faces start open.
import {scene, solid, knob, glsl, lib} from '../../../js/scenegen/index.js';
import {hyperbolicTiling, gloss, metal, sphereLight} from '../../../js/presets/index.js';

const order = knob('order', {
    label: 'Third order',
    type: 'int',
    min: 7,
    max: 14,
    value: 7,
});
const faces = knob('showFaces', {label: 'Fill triangles', type: 'bool', value: false});
const edges = knob('edgeWidth', {
    label: 'Edges',
    max: 0.06,
    step: 0.001,
    value: 0.011,
});
const vertices = knob('vertexSize', {
    label: 'Vertices',
    max: 0.12,
    step: 0.001,
    value: 0.042,
});
const slide = knob('slide', {
    label: 'Shift centre',
    min: -2,
    max: 2,
    value: 0,
});

const copper = metal({specular: [0.97, 0.47, 0.19], gloss: 0.6, roughness: 0.2});
const ivory = gloss({diffuse: [0.93, 0.78, 0.5], gloss: 0.12, roughness: 0.15});
const ruby = gloss({diffuse: [0.8, 0.02, 0.028], gloss: 0.16, roughness: 0.13});
const jade = gloss({diffuse: [0.02, 0.38, 0.35], gloss: 0.16, roughness: 0.12});
const ink = gloss({diffuse: [0.009, 0.018, 0.04], gloss: 0.01, roughness: 0.4});

export default scene({
    objects: [
        solid('lattice', {
            shape: hyperbolicTiling([2, 3, order], {
                faces,
                edges,
                vertices,
                slide,
                depth: 0.01,
                relief: 0.008,
            }),
            material: ink
                .where(glsl`tileData.y == 1.0`, jade)
                .where(glsl`tileData.x == 1.0`, copper)
                .where(glsl`tileData.x == 2.0`, ivory)
                .where(glsl`tileData.x == 2.0 && chamberData.corners.y < ${vertices}`, jade)
                .where(glsl`tileData.x == 2.0 && chamberData.corners.z < ${vertices}`, ruby),
        }),
        solid('backing', {
            at: [0, 0, -0.15],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: ink,
        }),
    ],
    lights: [
        sphereLight({at: [2, 2, 2.8], radius: 1.3, power: 2.5}),
    ],
    sky: {type: 'gradient', top: [0.86, 0.85, 0.78], bottom: [0.24, 0.26, 0.33]},
    march: {epsilon: 0.000015, normalEpsilon: 0.00003, maxSteps: 520},
});
