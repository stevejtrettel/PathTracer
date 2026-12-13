// Draw each cross-section in the plane, then turn it into a solid.
import {scene, solid, profile, knob} from '../../../js/scenegen/index.js';
import {sphereLight, gloss, metal} from '../../../js/presets/index.js';

const sides = knob('sides', {type: 'int', min: 3, max: 12, value: 6, step: 1});

const cup = profile.arc({radius: 0.91, halfAngle: 95})
    .rotate(-90)
    .translate([0, 0.39])
    .round(0.045);
const foot = profile.circle({radius: 0.065}).translate([0.38, -0.51]);
const bowl = cup.union(foot).revolve();

const frame = profile.polygon({sides, radius: 0.96})
    .shell(0.095)
    .extrude(0.16, {rounding: 0.028});

const ring = profile.triangle({a: [-0.23, -0.2], b: [0.23, -0.2], c: [0.04, 0.27]})
    .round(0.048)
    .revolve(0.68);

export default scene({
    objects: [
        solid('bowl', {
            shape: bowl.rotate([1, 0, 0], 24), at: [-2.3, 0, 0],
            material: gloss({diffuse: [0.73, 0.64, 0.51], gloss: 0.09, roughness: 0.05}),
        }),
        solid('frame', {
            shape: frame.rotate([1, 0, 0], 21).rotate([0, 0, 1], 17),
            material: metal({specular: [0.23, 0.742, 0.763], roughness: 0.22, gloss: 0.70}),
        }),
        solid('ring', {
            shape: ring.rotate([1, 0, 0], 48).rotate([0, 0, 1], 32), at: [2.3, 0, 0],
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
