import {scene, solid, profile, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const width = knob('seamWidth', {
    label: 'Seam width',
    min: 0,
    max: 0.045,
    step: 0.001,
    value: 0.029,
});
const seed = knob('seed', {
    label: 'Fracture seed',
    min: 0,
    max: 5,
    value: 0,
});

const wall = profile.arc({radius: 1, halfAngle: 82})
    .rotate(-90)
    .translate([0, 1.1])
    .round(0.064);
const foot = profile.circle({radius: 0.075}).translate([0.32, 0.075]);
const bowl = wall.union(foot, {blend: 0.035}).revolve();

const scale = 1.04;
const broken = bowl.crack({scale, width, seed, through: true});

// Restore the whole bowl. Gold occupies exactly the gaps that crack() removed.
const glaze = gloss({diffuse: [0.018, 0.12, 0.15], roughness: 0.16});
const gold = metal({specular: metals.gold, gloss: 0.65, roughness: 0.23});
const seam = glsl`crackEdge(q, ${scale}, ${seed}) < 0.5 * ${width}`;
const repaired = glaze.where(seam, gold);

export default scene({
    objects: [
        solid('intact', {
            at: [-2.45, 0, 0],
            shape: bowl,
            material: glaze,
        }),
        solid('broken', {
            shape: broken,
            material: glaze,
        }),
        solid('repaired', {
            at: [2.45, 0, 0],
            shape: bowl,
            material: repaired,
        }),
    ],
    environment: studio({size: 1.6, color: [0.32, 0.255, 0.19]}),
});
