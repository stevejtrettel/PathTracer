import {scene, solid, shapes, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, sphereLight} from '../../../js/presets/index.js';
import {planeSeed} from './projection.js';
import source from './plane.glsl?raw';

const {mosaic} = shapes(source);
const steps = knob('steps', {label: 'Replacements', type: 'int', min: 0, max: 48, value: 29});
const rise = knob('rise', {label: 'Relief', min: 0.005, max: 0.14, value: 0.074});

const ivory = gloss({diffuse: [0.8, 0.70, 0.54], gloss: 0.08, roughness: 0.23});
const blue = gloss({diffuse: [0.012, 0.078, 0.104], gloss: 0.09, roughness: 0.2});
const teal = gloss({diffuse: [0.013, 0.156, 0.15], gloss: 0.08, roughness: 0.22});
const brass = metal({specular: metals.brass, roughness: 0.23});
const grout = gloss({diffuse: [0.013, 0.018, 0.023], gloss: 0.02, roughness: 0.4});

export default scene({
    objects: [
        solid('packing', {
            shape: mosaic({seed: planeSeed, steps, rise}),
            material: ivory
                .where(glsl`diskData.slot == 0`, blue)
                .where(glsl`diskData.slot == 3`, teal)
                .where(glsl`q.z < mosaicHeight(diskData.radius, ${rise}) - 0.0001`, brass)
                .where(glsl`q.z < 0.0001`, grout),
        }),
    ],
    sky: {type: 'gradient', top: [0.55, 0.64, 0.8], bottom: [0.19, 0.14, 0.1]},
    lights: [sphereLight({at: [-8, 5, 4], radius: 2.1, power: 12, color: [1, 0.88, 0.69]})],
    march: {epsilon: 0.00002, normalEpsilon: 0.00004, maxSteps: 420},
});
