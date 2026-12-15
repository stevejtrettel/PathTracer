import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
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

export default scene({
    objects: [
        solid('tray', {
            at: [0, 0.645, 0],
            shape: tray,
            rotate: {axis: [0, 1, 0], angle: -24},
            material: walnut({scale, offset: [0, 0.45, 1.12], roughness: 0.24}),
        }),
    ],
    environment: studio({color: [0.23, 0.2, 0.17]}),
});
