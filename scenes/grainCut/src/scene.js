import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {walnut, studio} from '../../../js/presets/index.js';

const scale = knob('grainScale', {
    label: 'Grain scale',
    min: 0.6,
    max: 3,
    value: 1.65,
});
const radius = knob('scoopRadius', {
    label: 'Scoop radius',
    min: 0.4,
    max: 0.98,
    value: 0.91,
});

const blank = lib.box({halfSize: [2, 0.6, 1.08]});
const scoop = lib.ball({radius}).translate([0, 0.68, 0]);
const tray = blank
    .subtract(scoop.translate([-1, 0, 0]))
    .subtract(scoop.translate([1, 0, 0]))
    .round(0.045);

// Stand the trunk upright so the growth rings cross the lips of both scoops.
const wood = walnut({
    point: glsl`q.yxz`,
    scale,
    offset: [0, 0.5, 1.8],
    ringsPerUnit: 5,
    figure: 0,
    gloss: 0.018,
});

export default scene({
    objects: [
        solid('tray', {
            at: [0, 0.645, 0],
            shape: tray,
            rotate: {axis: [0, 1, 0], angle: -13},
            material: wood,
        }),
    ],
    environment: studio({color: [0.23, 0.2, 0.17]}),
});
