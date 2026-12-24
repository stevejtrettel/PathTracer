import {scene, group, solid, lib, knob} from '../../../js/scenegen/index.js';
import {gloss, studio} from '../../../js/presets/index.js';

const width = knob('blendWidth', {
    label: 'Blend width',
    min: 0,
    max: 0.8,
    value: 0.5,
});

const ball = lib.ball({radius: 1});
const left = ball.translate([-0.65, 0, 0]);
const right = ball.translate([0.65, 0, 0]);
const glaze = gloss({diffuse: [0.04, 0.37, 0.36], roughness: 0.16});

// Slice a flat base so even the narrowing lens stays on the table.
const base = lib.halfSpace({normal: [0, 1, 0]}).translate([0, -0.4, 0]);

function sample(name, shape, x, turn) {
    return solid(name, {
        at: [x, 0.4, 0],
        shape: shape.subtract(base).rotateY(turn),
        material: glaze,
    });
}

function row(name, blend) {
    return group(name, [
        sample('union', left.union(right, {blend}), -2.05, -19),
        sample('intersection', left.intersect(right, {blend}), 0.62, -39),
        sample('difference', left.subtract(right, {blend}), 3.11, -63),
    ]);
}

export default scene({
    objects: [
        row('sharp', 0).translate([0, 0, -1.96]),
        row('smooth', width).translate([0, 0, 1.96]),
    ],
    environment: studio({size: 1.65, color: [0.125, 0.094, 0.075]}),
});
