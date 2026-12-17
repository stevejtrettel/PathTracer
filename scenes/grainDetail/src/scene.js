import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {walnut, studio} from '../../../js/presets/index.js';

const depth = knob('poreDepth', {
    label: 'Bump depth',
    max: 0.006,
    step: 0.0001,
    value: 0.0025,
});

// Both boards are cut from the same part of the pattern.
const board = lib.box({halfSize: [1, 0.18, 1.31]}).round(0.045);
const finish = {roughness: 0.15, gloss: 0.12, scale: 1.45, offset: [0.4, -0.55, 1.9]};

export default scene({
    objects: [
        solid('polished', {
            at: [-1.14, 0.225, 0],
            shape: board,
            material: walnut(finish),
        }),
        // The pores darken and roughen the grain. The slider tilts its normals.
        solid('textured', {
            at: [1.14, 0.225, 0],
            shape: board,
            material: walnut({...finish, textured: true, bump: depth}),
        }),
    ],
    environment: studio(),
});
