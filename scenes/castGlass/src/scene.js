import {scene, solid, trace, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {glass, matte, stoneware, sphereLight, quadLight} from '../../../js/presets/index.js';
import source from './tiles.glsl?raw';

const {castTile} = shapes(source);

const valence = knob('valence', {
    label: 'Squares per vertex',
    type: 'int',
    min: 5,
    max: 6,
    value: 6,
});
const twoTints = knob('twoTints', {
    label: 'Two glass colors',
    type: 'bool',
    value: true,
});
const second = knob('secondTint', {
    label: 'Second tint',
    type: 'color',
    value: [0.79, 0.44, 0.14],
});
const offset = knob('shift', {
    label: 'Translation from vertex',
    min: -1.2,
    max: 1.2,
    value: 0,
});

// Put a vertex at the origin for either square tiling.
function vertexDistance(n){
    const inradius = Math.acosh(Math.cos(Math.PI/n) / Math.sin(Math.PI/4));
    return Math.atanh(Math.SQRT2 * Math.tanh(inradius));
}
const shift = glsl`(${offset} + (${valence} == 5 ? ${vertexDistance(5)} : ${vertexDistance(6)}))`;
const tint = glsl`(${twoTints} && secondGlass(q, ${shift}, ${valence})
    ? ${second} : vec3(0.19, 0.55, 0.61))`;

const crown = knob('crown', {
    label: 'Crown height',
    min: 0.02,
    max: 0.32,
    value: 0.145,
});
const joint = knob('joint', {
    label: 'Gap half-width',
    min: 0.005,
    max: 0.08,
    value: 0.012,
});

const distance = knob('wallDistance', {
    label: 'Wall distance',
    min: 0.1,
    max: 0.95,
    value: 0.74,
});

export default scene({
    objects: [
        solid('squares', {
            shape: castTile({shift, crown, joint, valence}),
            material: glass({
                ior: 1.51, tint, depth: 0.14, roughness: 0.009,
            }),
        }).rotateX(90).rotateZ(18),
    ],
    environment: [
        trace.halfSpace('wall', {
            at: glsl`vec3(0., 0., -${distance})`, normal: [0, 0, 1],
            material: stoneware({scale: 0.68, iron: 0.12}),
        }),
        // Feather the key across the wall so the left edge of the glass stays visible.
        trace.box('flag', {
            at: [-5.035, 0, 3.74], halfSize: [1, 3, 0.01],
            material: matte({diffuse: [0.01, 0.01, 0.01]}),
        }),
    ],
    lights: [
        sphereLight({
            name: 'key', at: [-4.6, 0.68, 4.3], radius: 0.235,
            power: 1030, color: [1, 0.95, 0.87],
        }),
        quadLight({
            name: 'strip', at: [2.7, 0.35, 2.9], u: [0.21, 0, -0.21], v: [0, 1.25, 0],
            power: 3.6,
        }),
    ],
    sky: {type: 'gradient', top: [0.3, 0.32, 0.35], bottom: [0.012, 0.013, 0.016]},
    march: {epsilon: 0.000014, normalEpsilon: 0.000028, maxSteps: 440},
});
