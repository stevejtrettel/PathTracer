import {scene, solid, shapes, knob, glsl, trace} from '../../../js/scenegen/index.js';
import {metal, metals, matte, quadLight} from '../../../js/presets/index.js';
import source from './weave.glsl?raw';

const {weave} = shapes(source);
const width = knob('width', {
    label: 'Ribbon half-width', min: 0.024, max: 0.062, value: 0.058,
});
const overlap = knob('overlap', {
    label: 'Radius beyond incircle', min: 0.095, max: 0.12, value: 0.105,
});
const silver = metal({specular: metals.silver, roughness: 0.24});
const gold = metal({specular: metals.gold, roughness: 0.25});
const wire = silver.where(glsl`partData == 1`, gold);

export default scene({
    objects: [
        solid('rings', {
            shape: weave({width, overlap}),
            material: wire,
        }),
    ],
    environment: trace.halfSpace('backing', {
        at: [0, 0, -0.064], normal: [0, 0, 1],
        material: matte({diffuse: [0.009, 0.016, 0.022]}),
    }),
    lights: [
        quadLight({
            name: 'window', at: [-1.8, 1.2, 1.35],
            u: [0.6, 0, 0.58], v: [0, 1.55, 0],
            power: 6, color: [1, 0.88, 0.73],
        }),
        quadLight({
            name: 'strip', at: [2.2, 0.15, 0.7],
            u: [0.06, 0, -0.18], v: [0, 1.65, 0],
            power: 7, color: [0.74, 0.87, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.38, 0.4, 0.45], bottom: [0.015, 0.013, 0.011]},
    march: {epsilon: 0.000013, normalEpsilon: 0.000026, maxSteps: 540},
});
