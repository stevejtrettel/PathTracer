import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {glass, studio} from '../../../js/presets/index.js';

const ior = knob('glassIndex', {
    label: 'Index of refraction',
    min: 1,
    max: 2,
    value: 1.5,
});
const depth = knob('tintDepth', {
    label: 'Tint depth',
    min: 0.2,
    max: 3,
    value: 1,
});

// After traveling 'depth' units inside, light retains 15% of its red,
// 82% of its green and 74% of its blue. Longer paths absorb more.
const seaGlass = glass({ior, tint: [0.15, 0.82, 0.74], depth});

function marble(name, x, radius) {
    return solid(name, {
        at: [x, radius, 0],
        shape: lib.ball({radius}),
        material: seaGlass,
    });
}

export default scene({
    objects: [
        marble('small', -1.65, 0.35),
        marble('mediumBall', -0.53, 0.62),
        marble('large', 1.12, 0.9),
    ],
    environment: studio({color: [0.44, 0.39, 0.34]}),
});
