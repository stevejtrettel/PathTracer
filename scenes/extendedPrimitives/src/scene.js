import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, maple, studio} from '../../../js/presets/index.js';

const edge = knob('frameEdge', {
    label: 'Strut half-thickness',
    min: 0.035,
    max: 0.28,
    step: 0.005,
    value: 0.085,
});
const flare = knob('flare', {
    label: 'Cone radius',
    min: 0.3,
    max: 0.83,
    value: 0.68,
});

const brass = metal({specular: metals.brass, gloss: 0.74, roughness: 0.22});
const ivory = gloss({diffuse: [0.91, 0.78, 0.56], roughness: 0.24});

export default scene({
    objects: [
        solid('frame', {
            at: [-2, 0.85, -1.03],
            shape: lib.boxFrame({halfSize: [0.76, 0.85, 0.76], halfThickness: edge}).rotateY(22),
            material: brass,
        }),
        solid('hourglass', {
            at: [0, 1.16, -1],
            shape: lib.doubleCone({halfHeight: 1.16, radius: flare}),
            material: gloss({diffuse: [0.69, 0.12, 0.055]}),
        }),
        solid('prism', {
            at: [2, 0.47, -0.97],
            shape: lib.triangle({radius: 0.94, halfDepth: 0.66}).rotateY(-26),
            material: ivory,
        }),
        solid('ellipsoid', {
            at: [-1.36, 0.56, 1.76],
            shape: lib.ellipsoid({radii: [1.12, 0.56, 0.74]}).rotateY(-14),
            material: gloss({diffuse: [0.024, 0.275, 0.285], roughness: 0.13}),
        }),
        solid('capsule', {
            at: [0, 0.43, 0],
            shape: lib.capsule({a: [-0.78, 0, 0], b: [0.78, 0, 0], radius: 0.43}),
            material: maple({scale: 1.3, roughness: 0.19}),
        }).rotateY(15).translate([1.37, 0, 1.76]),
    ],
    environment: studio({size: 1.5, color: [0.095, 0.13, 0.19]}),
});
