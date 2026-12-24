import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const spacing = knob('spacing', {
    label: 'Cell width',
    min: 1.08,
    max: 1.36,
    value: 1.14,
});

// The limit counts copies on each side of the center along x, y and z.
const tile = lib.box({halfSize: [0.38, 0.09, 0.38]}).round(0.08);

export default scene({
    objects: [
        solid('tiles', {
            at: [0, 0.17, 0],
            shape: tile.repeat({spacing, limit: [2, 0, 1]}),
            material: gloss({diffuse: [0.88, 0.33, 0.045], roughness: 0.2}),
        }),
    ],
    environment: studio({size: 1.6, color: [0.026, 0.11, 0.16]}),
});
