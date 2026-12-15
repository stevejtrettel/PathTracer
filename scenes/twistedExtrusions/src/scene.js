import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const twist = knob('twist', {
    label: 'Twist (degrees)',
    min: -360,
    max: 360,
    step: 1,
    value: 240,
});

// Three overlapping disks form the clover at the top of each column.
const lobe = profile.circle({radius: 0.4}).translate([0.4, 0]);
const clover = lobe
    .union(lobe.rotate(120), {blend: 0.1})
    .union(lobe.rotate(-120), {blend: 0.1});

const halfDepth = 1.24;
const straight = clover.extrude(halfDepth);
const gentle = clover.twist({halfDepth, angle: 60});
const spiral = clover.twist({halfDepth, angle: twist});
const glaze = gloss({diffuse: [0.038, 0.14, 0.49], gloss: 0.1, roughness: 0.17});

function column(name, shape, x) {
    return solid(name, {
        at: [x, halfDepth, 0],
        shape: shape.rotateX(-90).rotateY(15),
        material: glaze,
    });
}

export default scene({
    objects: [
        column('straight', straight, -2.08),
        column('gentle', gentle, 0),
        column('spiral', spiral, 2.08),
    ],
    environment: studio({size: 1.4, color: [0.235, 0.21, 0.185]}),
});
