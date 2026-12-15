import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {walnut, windowRoom, matte} from '../../../js/presets/index.js';

const radius = knob('boreRadius', {
    label: 'Bore radius',
    min: 0.1,
    max: 0.85,
    value: 0.58,
});
const block = lib.box({halfSize: [1, 1, 0.55]});

// A cylinder starts upright. Turn it toward the front face before cutting.
const drill = lib.cylinder({radius, halfHeight: 1, rounding: 0}).rotateX(90);
const frame = solid('frame', {
    shape: block.subtract(drill).round(0.035),
    material: walnut({scale: 1.4}),
});

export default scene({
    objects: [frame.rotateY(-23).translate([0, 1.035, 0])],
    environment: windowRoom({table: matte({diffuse: [0.38, 0.35, 0.31]})}),
});
