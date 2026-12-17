// Change these four signed curvatures to choose the whole packing.
// Try [-1, 2, 2, 3], [-2, 3, 6, 7] or [-6, 11, 14, 15].
import {scene, solid, knob, lib, glsl} from '../../../js/scenegen/index.js';
import {apollonianPacking, descartesSeed, gloss, metal, sphereLight} from '../../../js/presets/index.js';

const bends = [-3, 5, 8, 8];
const symmetric = knob('symmetric', {label: 'Three equal circles', type: 'bool', value: false});
const steps = knob('steps', {
    label: 'Replacements',
    type: 'int',
    min: 0,
    max: 60,
    value: 22,
});
const pearls = knob('pearls', {label: 'Lift to spheres', type: 'bool', value: false});

// The symmetric option is just a second Descartes quadruple.
const k = 1 + 2/Math.sqrt(3);
const equal = descartesSeed([-1, k, k, k]);

const packing = apollonianPacking(bends, {
    steps,
    geometry: ({seed, bendScale}) => lib.descartes({
        seed: glsl`${symmetric} ? ${equal} : ${seed}`,
        bendScale: glsl`${symmetric} ? 1.0 : ${bendScale}`,
        steps,
        pearls,
        depth: 0.018,
        extent: 4,
    }),
});

const enamel = diffuse => gloss({diffuse, gloss: 0.06, roughness: 0.2});
const gold = metal({specular: [0.98, 0.61, 0.19], gloss: 0.55, roughness: 0.21});
const ink = enamel([0.009, 0.021, 0.038]);

export default scene({
    objects: [
        solid('packing', {
            shape: packing,
            material: enamel([0.018, 0.41, 0.35])
                .where(glsl`packingData.slot == 3`, enamel([0.94, 0.77, 0.46]))
                .where(glsl`packingData.slot == 2`, enamel([0.72, 0.11, 0.038]))
                .where(glsl`packingData.slot == 1`, enamel([0.012, 0.13, 0.18]))
                .where(glsl`!${pearls} && -packingData.gap < 0.027*packingData.radius`, gold)
                .where(glsl`!${pearls} && packingData.gap > 0.0`, ink),
        }),
        solid('backdrop', {
            at: [0, 0, -1.02],
            shape: lib.halfSpace({normal: [0, 0, 1]}),
            material: ink,
        }),
    ],
    lights: [
        sphereLight({at: [-2.4, 2.8, 3.8], radius: 1.8, power: 3.4}),
    ],
    sky: {type: 'gradient', top: [0.85, 0.92, 1], bottom: [0.17, 0.14, 0.13]},
    march: {epsilon: 0.000032, normalEpsilon: 0.00006, maxSteps: 430},
});
