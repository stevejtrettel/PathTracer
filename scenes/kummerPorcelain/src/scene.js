import {scene, surface, lib, varieties} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

const porcelain = gloss({diffuse: [0.84, 0.78, 0.67], gloss: 0.09, roughness: 0.045});

export default scene({
    objects: [
        surface('kummer', {
            shape: varieties.kummer({view: 'affine'}),
            clip: lib.ball({radius: 1.83}),
            front: porcelain,
            back: porcelain,
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [-4, 6, 4], radius: 2, power: 8, color: [1, 0.9, 0.76]}),
        sphereLight({name: 'rim', at: [4, 2, -5], radius: 1.6, power: 8, color: [0.46, 0.75, 1]}),
        sphereLight({name: 'fill', at: [9, 3, 5], radius: 2.2, power: 4}),
    ],

    sky: {type: 'gradient', top: [0.13, 0.24, 0.29], bottom: [0.025, 0.04, 0.07]},
    march: {epsilon: 0.0002},
});
