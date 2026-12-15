import {scene, solid, lib, knob, material} from '../../../js/scenegen/index.js';
import {studio} from '../../../js/presets/index.js';

const tint = knob('filterTint', {
    label: 'Tint',
    type: 'color',
    value: [0.06, 0.51, 0.74],
});
const depth = knob('filterDepth', {
    label: 'Tint depth',
    min: 0.15,
    max: 3,
    value: 1,
});
// Let light enter the glass, then tint it over the distance it travels.
const filter = material({transmit: 1, ior: 1.49, tint, depth});

function sample(name, x, thickness) {
    return solid(name, {
        at: [x, 0.96, 0],
        material: filter,
        shape: lib.box({halfSize: [0.63, 0.92, thickness / 2 - 0.04]}).round(0.04),
    });
}

export default scene({
    objects: [
        sample('thin', -2.28, 0.2),
        sample('second', -0.76, 0.5),
        sample('third', 0.76, 1),
        sample('thick', 2.28, 2),
    ],
    environment: studio({color: [0.62, 0.57, 0.5]}),
});
