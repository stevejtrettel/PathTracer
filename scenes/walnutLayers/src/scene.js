import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {walnut, rakingLight} from '../../../js/presets/index.js';

const depth = knob('grainDepth', {
    label: 'Bump depth',
    max: 0.01,
    step: 0.0001,
    value: 0.005,
});

// A shared offset puts the same growth rings on all three boards.
const cut = {scale: 1.6, offset: [0.4, -0.55, 1.9], gloss: 0.11, roughness: 0.08};

const board = lib.box({halfSize: [0.89, 0.16, 1.5]}).round(0.035);

function sample(name, x, material) {
    return solid(name, {
        at: [x, 0.195, 0],
        shape: board,
        material,
    });
}

export default scene({
    objects: [
        sample('colorOnly', -1.96, walnut(cut)),
        sample('variedPolish', 0, walnut({...cut, textured: true})),
        sample('fullGrain', 1.96, walnut({...cut, textured: true, bump: depth})),
    ],
    environment: rakingLight(),
});
