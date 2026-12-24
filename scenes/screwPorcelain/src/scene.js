import {scene, surface, lib, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../../shared/studios/glassStudio.js';
import source from './helicoid.glsl?raw';

const {spiral} = shapes(source);
const twist = knob('twist', {
    label: 'Twist',
    min: 0.6,
    max: 6,
    value: 4.2,
});
const span = knob('span', {
    label: 'Half width',
    min: 0.35,
    max: 1.5,
    value: 0.70,
});
const gold = metal({specular: metals.gold, roughness: 0.21});

// Hyperbolic distance from the x axis in the ball model.
const radial = glsl`asinh(2.*length(q.yz)/max(0.00001, 1.-dot(q, q)))`;
const glaze = diffuse => gloss({diffuse, gloss: 0.095, roughness: 0.17})
    .where(glsl`${radial} > ${span}-0.036 || abs(${radial}-${span}+0.105)<0.008`, gold);
const studio = glassStudio({glow: [0.12, 0.053, 0.023], center: [-2, 1]});
studio.lights.push(quadLight({
    name: 'fill', at: [0, 0.5, 4], u: [2, 0, 0], v: [0, 1.8, 0], power: 1.65,
}));

export default scene({
    objects: [
        surface('ribbon', {
            shape: spiral({twist}),
            clip: lib.ball({radius: 0.982}).modify(glsl`
                max(d, (2.*length(q.yz) - sinh(${span})*(1.-dot(q, q)))/(2.+2.*sinh(${span})))`),
            bound: glsl`length(q)-0.982`,
            front: glaze([0.59, 0.048, 0.017]),
            back: glaze([0.87, 0.7, 0.45]),
        }).rotateX(18).rotateY(7).rotateZ(-22),
    ],
    environment: studio,
    march: {epsilon: 0.000015, normalEpsilon: 0.00003, maxSteps: 720},
});
