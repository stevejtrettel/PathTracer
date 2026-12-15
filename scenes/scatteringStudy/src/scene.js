import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {subsurface, studio} from '../../../js/presets/index.js';

const tint = knob('waxTint', {
    label: 'Tint',
    type: 'color',
    value: [0.98, 0.53, 0.18],
});
const depth = knob('waxDepth', {
    label: 'Tint depth',
    min: 0.1,
    max: 3,
    value: 1.25,
});
const scatter = knob('waxScatter', {
    label: 'Scatter',
    min: 0,
    max: 1,
    value: 0.97,
});

function wax(name, x, meanFreePath) {
    return solid(name, {
        at: [x, 1, 0],
        shape: lib.ball({radius: 1}).flute({spacing: 0.26, depth: 0.035}),
        material: subsurface({tint, depth, scatter, meanFreePath, roughness: 0.23}),
    });
}

export default scene({
    objects: [wax('short', -2.15, 0.07), wax('mediumBall', 0, 0.3), wax('long', 2.15, 1.2)],
    environment: studio({color: [0.12, 0.095, 0.08]}),
});
