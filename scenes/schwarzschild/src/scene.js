import {scene, solid, lib, knob} from '../../../js/scenegen/index.js';
import {schwarzschild} from '../../shared/optics/schwarzschild.js';
import {opticalGrid} from '../../shared/optics/opticalGrid.js';

// Same chart and camera as blackhole, with an uncharged hole at the origin.
const mass = knob('mass', {label: 'Mass', min: 0, max: 0.5, step: 0.005, value: 0.25});

export default scene({
    objects: [
        solid('space', {
            shape: lib.ball({radius: 40}),
            material: schwarzschild(mass),
        }),
    ],
    environment: opticalGrid,
    march: {maxSteps: 1200, maxDist: 120},
});
