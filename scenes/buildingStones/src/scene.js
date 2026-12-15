import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {marble, granite, slate, concrete, studio} from '../../../js/presets/index.js';

const scale = knob('stoneScale', {
    label: 'Pattern scale',
    min: 0.4,
    max: 3,
    value: 1.4,
});
const block = lib.box({halfSize: [0.57, 1, 0.47]}).round(0.045);

function sample(name, x, stone) {
    return solid(name, {
        at: [x, 1.045, 0],
        shape: block,
        rotate: {axis: [0, 1, 0], angle: -22},
        material: stone({scale}),
    });
}

export default scene({
    objects: [
        sample('veins', -2.43, marble),
        sample('aggregate', -0.81, concrete),
        sample('crystals', 0.81, granite),
        sample('layers', 2.43, slate),
    ],
    environment: studio({color: [0.23, 0.19, 0.16]}),
});
