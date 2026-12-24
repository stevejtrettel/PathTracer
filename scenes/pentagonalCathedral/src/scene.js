import {scene, trace, solid, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, sphereLight, glass} from '../../../js/presets/index.js';
import source from './vault.glsl?raw';

const {vault} = shapes(source);
const spin = knob('spin', {label: '4D rotation', min: -90, max: 90, step: 0.01, value: -12.436});
const ribs = knob('ribs', {label: 'Rib radius', min: 0.008, max: 0.04, step: 0.001, value: 0.013});
const opening = knob('opening', {label: 'Panel width', min: 0.05, max: 0.19, step: 0.001, value: 0.08});
const brass = metal({specular: metals.brass, roughness: 0.26});
const stone = gloss({diffuse: [0.71, 0.62, 0.48], gloss: 0.035, roughness: 0.37});

export default scene({
    objects: [
        solid('vault', {
            shape: vault({spin, ribs, opening}),
            materials: {
                frame: stone.where(glsl`vaultCoordinates(q, ${spin}).y > 0.052`, brass),
                pane: glass({ior: 1.32, absorb: glsl`vaultDye(q, ${spin})`}),
            },
        }).rotateX(-29.41445).rotateZ(180),
    ],
    environment: trace.halfSpace('floor', {
        at: [0, -0.04, 0], normal: [0, 1, 0],
        material: gloss({diffuse: [0.008, 0.009, 0.014], gloss: 0.21, roughness: 0.018})
            .where(glsl`abs(abs(q.x) - 0.045) < 0.0008`, brass),
    }),
    lights: [
        sphereLight({name: 'interior', at: [-0.021, 0.032, 0.09], radius: 0.032, power: 9, color: [1, 0.86, 0.66]}),
        sphereLight({name: 'oculus', at: [0, 0.07, -4], radius: 0.68, power: 5, color: [1, 0.72, 0.36]}),
        sphereLight({name: 'key', at: [-0.28, 0.24, 0.04], radius: 0.041, power: 10, color: [1, 0.8, 0.59]}),
        sphereLight({name: 'rim', at: [0.34, 0.32, 0.16], radius: 0.18, power: 4, color: [0.48, 0.72, 1]}),
    ],
    sky: {type: 'gradient', top: [0.85, 1.08, 1.4], bottom: [0.035, 0.045, 0.075]},
    march: {epsilon: 0.00001, normalEpsilon: 0.00002, maxSteps: 520},
});
