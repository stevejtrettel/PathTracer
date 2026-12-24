import {scene, solid, shapes, knob, trace, glsl} from '../../../js/scenegen/index.js';
import {
    metal, metals, gloss, matte, quadLight, hyperbolicTiling,
} from '../../../js/presets/index.js';
import source from './dual.glsl?raw';

const {dual} = shapes(source);
const lift = knob('lift', {
    label: 'Wire height',
    min: 0.055,
    max: 0.18,
    value: 0.058,
});
const width = knob('width', {
    label: 'Gold radius',
    min: 0.009,
    max: 0.020,
    value: 0.015,
});

export default scene({
    objects: [
        solid('porcelain', {
            shape: hyperbolicTiling([7, 3], {
                faces: true,
                edges: 0.014,
                vertices: 0.022,
                depth: 0.019,
            }),
            material: gloss({
                diffuse: glsl`tileData.z < 0.1 ? vec3(0.015, 0.30, 0.25)
                    : tileData.z < 1.2 ? vec3(0.012, 0.103, 0.14) : vec3(0.006, 0.028, 0.063)`,
                gloss: 0.06, roughness: 0.24,
            }).where(glsl`tileData.x > 0.5`, matte({diffuse: [0.62, 0.74, 0.72]})),
        }),
        // Join the centers of adjacent heptagons to get the triangular dual.
        solid('gold', {
            shape: dual({width, lift}),
            material: metal({specular: metals.gold, roughness: 0.21}),
        }),
    ],
    environment: trace.halfSpace('ground', {
        at: [0, 0, -0.045], normal: [0, 0, 1],
        material: matte({diffuse: [0.009, 0.043, 0.052]}),
    }),
    lights: [
        quadLight({
            name: 'key',
            at: [-1.7, 1.2, 2],
            u: [0.6, 0, 0.5],
            v: [0, 1, 0],
            power: 6,
        }),
        quadLight({
            name: 'rim',
            at: [1.8, -1, 0.7],
            u: [0.09, 0, -0.25],
            v: [0, 1, 0],
            power: 6,
        }),
    ],
    sky: {type: 'gradient', top: [0.34, 0.38, 0.42], bottom: [0.03, 0.025, 0.018]},
    march: {epsilon: 0.000014, normalEpsilon: 0.00003, maxSteps: 480},
});
