import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const wall = knob('wallThickness', {
    label: 'Wall thickness',
    min: 0.04,
    max: 0.42,
    value: 0.15,
});

const box = lib.box({halfSize: [1, 1, 1]});
// Rounding grows the box by 0.5 on each side. Start smaller to match the other two.
const rounded = lib.box({halfSize: [0.5, 0.5, 0.5]}).round(0.5);
const enamel = gloss({diffuse: [0.59, 0.095, 0.058], roughness: 0.18});

// Cut through the finished shells to expose the walls and leave the tops open.
const lid = lib.halfSpace({normal: [0, -1, 0]}).translate([0, 0.32, 0]);

function section(name, shape, x) {
    return solid(name, {
        at: [x, 1, 0],
        shape: shape.subtract(lid).rotateY(22),
        material: enamel,
    });
}

export default scene({
    objects: [
        section('solidBox', box, -2.9),
        section('squareShell', box.shell({inward: wall}), 0),
        section('roundedShell', rounded.shell({inward: wall}), 2.9),
    ],
    environment: studio({size: 1.65, color: [0.255, 0.235, 0.205]}),
});
