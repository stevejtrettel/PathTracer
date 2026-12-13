import {scene, surface, lib, varieties} from '../../../js/scenegen/index.js';
import {gloss, sphereLight} from '../../../js/presets/index.js';

const violet = gloss({diffuse: [0.255, 0.145, 0.43], gloss: 0.16, roughness: 0.005});

export default scene({
    objects: [
        surface('barth', {
            shape: varieties.barthSextic({view: 'affine'}),
            clip: lib.ball({radius: 5.0}),
            front: violet,
            back: violet,
        }),
    ],

    lights: [
        sphereLight({name: 'key', at: [0.65, 1.5, 5], radius: 0.45, power: 15, color: [1, 0.88, 0.83]}),
        sphereLight({name: 'rim', at: [-1.4, 5, -2.9], radius: 0.98, power: 10, color: [1, 0.62, 0.18]}),
        sphereLight({name: 'fill', at: [1.9, 3.35, 1.85], radius: 0.38, power: 18, color: [1, 0.91, 0.98]}),
        sphereLight({name: 'edge', at: [1.85, 4, -3.1], radius: 0.55, power: 9, color: [1, 0.56, 0.17]}),
    ],

    sky: {type: 'gradient', top: [0.30, 0.225, 0.16], bottom: [0.06, 0.045, 0.03]},
    march: {epsilon: 0.00016},
});
