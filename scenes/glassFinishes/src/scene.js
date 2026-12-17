import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {glass, studio} from '../../../js/presets/index.js';

const ior = knob('indexGlass', {
    label: 'Index of refraction',
    min: 1,
    max: 2,
    value: 1.5,
});
const tint = knob('tintGlass', {
    label: 'Tint',
    type: 'color',
    value: [0.08, 0.73, 0.65],
});
const depth = knob('depthGlass', {
    label: 'Tint depth',
    min: 0.1,
    max: 3,
    value: 1,
});
const frost = knob('frost', {
    label: 'Frost',
    min: 0,
    max: 0.8,
    value: 0.38,
});

const clear = glass({ior});
const tinted = clear.with({tint, depth});
const frosted = tinted.with({roughness: frost});

function block(name, x, material) {
    return solid(name, {
        at: [x, 1, 0],
        shape: lib
            .box({halfSize: [0.72, 0.88, 0.44]})
            .round(0.12)
            .rotate([0, 1, 0], 23),
        material,
    });
}

export default scene({
    objects: [
        block('clear', -2.1, clear),
        block('tinted', 0, tinted),
        block('frosted', 2.1, frosted),
    ],
    environment: studio({color: [0.42, 0.37, 0.32]}),
});
