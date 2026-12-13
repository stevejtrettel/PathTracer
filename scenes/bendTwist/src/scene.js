// A partial revolution beside a twisted extrusion. Both angles are
// measured in degrees from one end to the other.
import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {sphereLight, metal} from '../../../js/presets/index.js';

const bend = knob('bendAngle', {label: 'Bend', min: 30, max: 360, value: 275});
const twist = knob('twistAngle', {label: 'Twist', min: -360, max: 360, value: 180});

const cuff = profile.polygon({sides: 6, radius: 0.235})
    .shell(0.032)
    .bend({radius: 0.72, angle: bend});

// Three overlapping disks with soft joins.
const lobe = profile.circle({radius: 0.26}).translate([0.23, 0]);
const column = lobe.union(lobe.rotate(120), {blend: 0.075})
    .union(lobe.rotate(-120), {blend: 0.075})
    .twist({halfDepth: 0.9, angle: twist});

export default scene({
    objects: [
        solid('cuff', {
            shape: cuff.rotate([0, 1, 0], 155).rotate([1, 0, 0], 52),
            at: [-0.91, 0, 0],
            material: metal({specular: [0.23, 0.742, 0.763], roughness: 0.22, gloss: 0.70}),
        }),
        solid('column', {
            shape: column.rotate([1, 0, 0], -66).rotate([0, 0, 1], -18),
            at: [1, 0, 0],
            material: metal({specular: [0.94, 0.605, 0.223], roughness: 0.24, gloss: 0.76}),
        }),
    ],
    sky: {type: 'gradient', top: [0.162, 0.201, 0.26], bottom: [0.046, 0.054, 0.076]},
    lights: [
        sphereLight({name: 'key', at: [-3.4, 6, 4.8], radius: 3.8, power: 4.6, color: [1, 0.93, 0.80]}),
        sphereLight({name: 'rim', at: [3.3, 5.6, -4.7], radius: 3.2, power: 7.7, color: [0.68, 0.83, 1]}),
        sphereLight({name: 'fill', at: [3, -4, 4], radius: 2.4, power: 1.35, color: [0.72, 0.89, 1]}),
        sphereLight({name: 'side', at: [-7, 0.15, -1.8], radius: 1.4, power: 4, color: [1, 0.82, 0.54]}),
    ],
    march: {epsilon: 0.00008},
});
