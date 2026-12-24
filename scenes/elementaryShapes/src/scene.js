import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const edge = knob('frameEdge', {
    label: 'Strut half-thickness',
    min: 0.025,
    max: 0.24,
    step: 0.005,
    value: 0.075,
});
const top = knob('coneTop', {
    label: 'Top radius',
    min: 0,
    max: 0.69,
    value: 0,
});

const enamel = diffuse => gloss({diffuse, roughness: 0.2});
const honey = enamel([0.86, 0.39, 0.055]);
const coral = enamel([0.7, 0.075, 0.04]);
const jade = enamel([0.018, 0.27, 0.27]);
const blue = enamel([0.035, 0.105, 0.41]);
const ivory = enamel([0.81, 0.68, 0.47]);

const halfSize = [0.61, 0.61, 0.61];
const cube = lib.box({halfSize}).rotateY(22);
const frame = lib.boxFrame({halfSize, halfThickness: edge}).rotateY(22);
const cone = lib.cone({halfHeight: 0.88, radiusLow: 0.69, radiusHigh: top});
const doubleCone = lib.doubleCone({halfHeight: 0.88, radius: 0.69});

const ball = lib.ball({radius: 0.68});
const ellipsoid = lib.ellipsoid({radii: [0.91, 0.49, 0.63]}).rotateY(-16);
const cylinder = lib.cylinder({radius: 0.53, halfHeight: 0.85, rounding: 0});
const capsule = lib.capsule({a: [0, -0.32, 0], b: [0, 0.32, 0], radius: 0.53});

const prism = lib.triangle({radius: 0.87, halfDepth: 0.58}).rotateY(-22);
const torus = lib.torus({ringRadius: 0.51, tubeRadius: 0.19}).rotateY(12);

function sample(name, shape, material, at) {
    return solid(name, {
        shape,
        material,
        at,
    });
}

export default scene({
    objects: [
        sample('cube', cube, honey, [-3.82, 0.61, -2.04]),
        sample('frame', frame, honey, [-1.98, 0.61, -2.04]),
        sample('prism', prism, ivory, [0, 0.435, -2.04]),
        sample('cone', cone, coral, [1.95, 0.88, -2.04]),
        sample('doubleCone', doubleCone, coral, [3.68, 0.88, -2.04]),

        sample('ball', ball, jade, [-3.82, 0.68, 1.91]),
        sample('ellipsoid', ellipsoid, jade, [-1.97, 0.49, 1.91]),
        sample('torus', torus, ivory, [0, 0.7, 1.91]),
        sample('cylinder', cylinder, blue, [1.97, 0.85, 1.91]),
        sample('capsule', capsule, blue, [3.58, 0.85, 1.91]),
    ],
    environment: studio({size: 1.8, color: [0.17, 0.14, 0.115]}),
});
