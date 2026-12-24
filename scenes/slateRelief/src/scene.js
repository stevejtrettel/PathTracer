import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {slate, rakingLight} from '../../../js/presets/index.js';

const depth = knob('reliefDepth', {
    label: 'Bump depth',
    max: 0.02,
    step: 0.0001,
    value: 0.012,
});
const stone = slate({
    scale: 2.1,
    layers: 12,
    textured: true,
    bump: depth,
    gloss: 0.08,
    roughness: 0.12,
});
const tile = lib.box({halfSize: [1.13, 0.17, 1.46]}).round(0.035);

// Both surfaces have the same mineral colors and roughness.
export default scene({
    objects: [
        solid('smoothTile', {
            at: [-1.24, 0.205, 0],
            shape: tile,
            material: stone.with({bump: null}),
        }),
        solid('raised', {
            at: [1.24, 0.205, 0],
            shape: tile,
            material: stone,
        }),
    ],
    environment: rakingLight(),
});
