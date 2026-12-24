import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metals, metal, sphereLight} from '../../../js/presets/index.js';
import source from './dual.glsl?raw';

const {graphs} = shapes(source);
const cut = knob('cut', {
    label: 'Ball radius',
    min: 0.56,
    max: 0.997,
    value: 0.974,
});
const porcelain = knob('porcelain', {
    label: 'Dodecahedral edges',
    min: 0.02,
    max: 0.16,
    value: 0.137,
});
const gold = knob('gold', {
    label: 'Cubic edges',
    min: 0.01,
    max: 0.14,
    value: 0.099,
});
// Cell center in Klein coordinates is (0,-k,-k). Convert to the ball.
const k = Math.sqrt(2*Math.cos(Math.PI/5)**2 - 1);
const t = k/(1+Math.sqrt(1-2*k*k));
const center = [0, -t, -t];
const ivory = gloss({diffuse: [0.84, 0.78, 0.67], gloss: 0.09, roughness: 0.14});
const wire = metal({specular: metals.gold, roughness: 0.2});

export default scene({
    objects: [
        solid('networks', {
            shape: graphs({center, porcelain, gold, cut}),
            material: ivory.where(glsl`partData == 1`, wire),
        }).rotateX(-103.28),
    ],
    lights: [
        sphereLight({name: 'key', at: [-0.35, 0.34, -0.12], radius: 0.11,
            power: 8, color: [1, 0.91, 0.79]}),
        sphereLight({name: 'side', at: [0.43, 0.18, -0.119], radius: 0.094,
            power: 9, color: [0.51, 0.73, 1]}),
        sphereLight({name: 'fill', at: [0.05, -0.145, -0.04], radius: 0.049,
            power: 4, color: [0.64, 0.81, 1]}),
    ],
    sky: {type: 'gradient', top: [0.22, 0.29, 0.46], bottom: [0.028, 0.05, 0.1]},
    march: {epsilon: 0.000015, normalEpsilon: 0.00003, maxSteps: 540},
});
