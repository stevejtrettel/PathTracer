import {scene, solid, lib, glsl, knob} from '../../../js/scenegen/index.js';
import {sphere, center, crystal, foot, study} from '../../shared/optics/paperweight.js';

const power = knob('power', {
    label: 'Disk glow',
    min: 0,
    max: 60,
    value: 13,
    step: 0.5,
});
const disk = lib.cylinder({radius: 0.53, halfHeight: 0.019, rounding: 0.016})
    .subtract(lib.cylinder({radius: 0.28, halfHeight: 0.1, rounding: 0}))
    .rotateZ(19);

export default scene({
    objects: [
        foot('base', 0),
        // Matching index fields let light cross the disk without a glass-air
        // interface. Glow accumulates along the curved path inside the disk.
        solid('disk', {
            at: center(0),
            shape: disk,
            material: crystal.with({glow: glsl`${power}*vec3(1, 0.24, 0.045)`}),
        }),
        solid('paperweight', {
            at: center(0),
            shape: sphere.subtract(disk),
            material: crystal,
        }),
    ],
    environment: study(0.65, 0.25),
    march: {epsilon: 0.0001, maxSteps: 550},
});
