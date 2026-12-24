import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import source from './orbit.glsl?raw';

const {octOrbit} = shapes(source);

const steps = knob('steps', {
    label: 'Inversions',
    type: 'int',
    min: 0,
    max: 7,
    value: 4,
});
const core = knob('core', {
    label: 'Central inversion',
    type: 'bool',
    value: true,
});

const porcelain = gloss({diffuse: [0.8, 0.72, 0.58], gloss: 0.06, roughness: 0.18});
const gold = metal({specular: metals.gold, roughness: 0.23});

export default scene({
    objects: [
        solid('orbit', {
            shape: octOrbit({steps, core}),
            material: porcelain.where(glsl`partData == 1`, gold),
        }).rotateX(45).rotateY(35.26439),
    ],
    ...studio({floor: -1.8, color: [0.016, 0.024, 0.035]}),
    march: {epsilon: 0.000011, normalEpsilon: 0.000024, maxSteps: 800},
});
