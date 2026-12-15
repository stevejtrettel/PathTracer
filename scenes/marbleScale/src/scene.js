import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {marble, studio} from '../../../js/presets/index.js';

const scale = knob('middleScale', {
    label: 'Center scale',
    min: 0.35,
    max: 2.5,
    value: 1,
});
const width = knob('veinWidth', {
    label: 'Vein width',
    min: 0.01,
    max: 0.12,
    value: 0.05,
});

function stone(name, x, size) {
    return solid(name, {
        at: [x, 1, 0],
        shape: lib.ball({radius: 1}),
        material: marble({scale: size, width}),
    });
}

export default scene({
    objects: [
        stone('fine', -2.15, 0.35),
        stone('middle', 0, scale),
        stone('coarse', 2.15, 2.5),
    ],
    environment: studio({color: [0.1, 0.13, 0.15]}),
});
