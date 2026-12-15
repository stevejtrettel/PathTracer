import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {metal, metals, windowRoom, matte} from '../../../js/presets/index.js';

// The copper and lighting stay fixed. Watch the window in the reflection.
const polish = knob('centerRoughness', {
    label: 'Center roughness',
    min: 0.02,
    max: 0.6,
    value: 0.22,
});

const copper = metal({specular: metals.copper});

function sample(name, x, roughness) {
    return solid(name, {
        at: [x, 1, 0],
        shape: lib.ball({radius: 1}),
        material: copper.roughness(roughness),
    });
}

export default scene({
    objects: [
        sample('leftBall', -2.15, 0.02),
        sample('centerBall', 0, polish),
        sample('rightBall', 2.15, 0.6),
    ],
    environment: windowRoom({table: matte({diffuse: [0.22, 0.24, 0.26]})}),
});
