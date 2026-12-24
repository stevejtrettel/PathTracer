import {scene, surface, lib, varieties, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, portraitStudio} from '../../../js/presets/index.js';

const pitch = knob('pitch', {
    label: 'Rise per radian',
    min: 0.13,
    max: 0.38,
    value: 0.21,
    step: 0.001,
});
const turn = knob('turn', {
    label: 'Turn helicoid (°)',
    min: 0,
    max: 360,
    value: 115,
});
const copper = metal({specular: metals.copper, gloss: 0.84, roughness: 0.19});
const enamel = gloss({diffuse: [0.006, 0.15, 0.165], gloss: 0.13, roughness: 0.145});
const cream = gloss({diffuse: [0.83, 0.67, 0.47], gloss: 0.09, roughness: 0.2});

// Both surfaces meet the same pair of horizontal planes.
const rim = glsl`abs(q.y) > 0.781`;
const outside = enamel.where(rim, copper);
const inside = cream.where(rim, copper);
const clip = lib.cylinder({radius: 1.24, halfHeight: 0.8, rounding: 0});

export default scene({
    objects: [
        surface('catenoid', {
            at: [-1.34, 0, 0],
            shape: varieties.catenoid().scale(0.57).rotate([1, 0, 0], -90),
            clip,
            front: outside,
            back: inside,
        }),
        surface('helicoid', {
            at: [1.34, 0, 0],
            shape: varieties.helicoid().scale(pitch)
                .rotate([1, 0, 0], -90).rotate([0, 1, 0], turn),
            clip,
            front: outside.where(glsl`length(q.xz) > 1.218`, copper),
            back: inside.where(glsl`length(q.xz) > 1.218`, copper),
        }),
    ],
    environment: portraitStudio({
        size: 1.65, floor: -0.801, color: [0.093, 0.079, 0.07], key: 8, rim: 12,
    }),
    march: {epsilon: 0.00005, maxSteps: 640},
});
