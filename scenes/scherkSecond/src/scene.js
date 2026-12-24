import {scene, solid, lib, variety, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, portraitStudio} from '../../../js/presets/index.js';

const angle = knob('turn', {
    label: 'Turn (°)',
    min: -30,
    max: 30,
    value: 21,
});
const transmission = knob('transmission', {
    label: 'Transmission',
    value: 0.68,
});
const rim = knob('rimWidth', {
    label: 'Gold border',
    min: 0,
    max: 0.07,
    step: 0.001,
    value: 0.032,
});

// Rotate the two asymptotic planes by 45° and shift by a quarter period.
// Seen along z, the two openings are centered at y = ±π in equation units.
const scherk = variety('cosh(sqrt(2)*x)-cosh(sqrt(2)*z)+2*cos(y)').scale(0.32);
const oval = lib.ball({radius: 1}).scale([1.12, 1.94, 1.12]);
const edge = glsl`length(q/vec3(1.12, 1.94, 1.12)) > 1.0-${rim}`;
const gold = metal({specular: metals.gold, gloss: 0.8, roughness: 0.18});
const porcelain = gloss({diffuse: [0.93, 0.82, 0.65], gloss: 0.11, roughness: 0.17})
    .with({transmit: transmission, ior: 1.4, meanFreePath: 0.055, scatter: 1});

export default scene({
    objects: [
        solid('scherk', {
            shape: scherk.rotate([0, 1, 0], angle).shell(0.032)
                .intersect(oval, {blend: 0.006}),
            rotate: {axis: [0, 0, 1], angle: -32},
            material: porcelain.where(edge, gold),
        }),
    ],
    environment: portraitStudio({size: 1.65, color: [0.024, 0.04, 0.058], key: 6, rim: 19}),
    march: {interior: 'march', epsilon: 0.00004, maxSteps: 800},
});
