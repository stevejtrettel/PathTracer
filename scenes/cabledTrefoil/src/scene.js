// A trefoil made from one continuous gold wire. The two passages of
// the trefoil through each meridian advance the profile by two places.
// Since 2 and 23 are coprime, one wire visits every place before closing.
import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {sphereLight, metal} from '../../../js/presets/index.js';

const wires = knob('wires', {
    label: 'Wires in section', type: 'int', min: 5, max: 48, step: 1, value: 23,
});
const wind = knob('wind', {
    label: 'Full twists per lap', type: 'int', min: -5, max: 5, step: 1, value: 3,
});
const shift = knob('shift', {
    label: 'Extra wire spacings per lap', type: 'int', min: -2, max: 2, step: 1, value: 1,
});
const fill = knob('fill', {
    label: 'Wire thickness', min: 0.35, max: 0.95, step: 0.01, value: 0.77,
});

const bundleRadius = 0.118;
const cable = lib.cabledKnot({
    ringRadius: 0.62, orbitRadius: 0.29, turns: 2, twists: 3,
    bundleRadius, wires,
    advance: glsl`${wind}*${wires} + ${shift}`,
    // Scale with half the chord between neighbouring centres so wires stay separate.
    wireRadius: glsl`${fill}*${bundleRadius}*sin(PI/float(${wires}))`,
});

export default scene({
    objects: [
        solid('trefoil', {
            shape: cable.rotate([0, 1, 0], -16).rotate([1, 0, 0], 69).rotate([0, 0, 1], -9),
            material: metal({specular: [0.96, 0.65, 0.28], roughness: 0.24, gloss: 0.87}),
        }),
    ],

    sky: {type: 'gradient', top: [0.136, 0.186, 0.239], bottom: [0.014, 0.022, 0.047]},
    lights: [
        sphereLight({name: 'key', at: [-3.4, 6, 4.8], radius: 3.8, power: 4.6, color: [1, 0.87, 0.67]}),
        sphereLight({name: 'rim', at: [3.3, 5.6, -4.7], radius: 3.2, power: 7.7, color: [0.68, 0.83, 1]}),
        sphereLight({name: 'fillLight', at: [3, -4, 4], radius: 2.4, power: 1.35, color: [0.72, 0.89, 1]}),
        sphereLight({name: 'side', at: [-7, 0.15, -1.8], radius: 1.4, power: 4, color: [1, 0.82, 0.54]}),
    ],
    march: {epsilon: 0.000065, maxSteps: 550},
});
