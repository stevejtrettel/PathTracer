import {scene, solid, profile, glsl, knob} from '../../../js/scenegen/index.js';
import {walnut, patterns, metal, metals, studio} from '../../../js/presets/index.js';

const threshold = knob('goldThreshold', {
    label: 'Gold coverage',
    min: 0.03,
    max: 0.28,
    value: 0.075,
});
const cut = {scale: 1.62, figure: 1.2};
const grain = patterns.walnut(cut);
const wood = walnut({...cut, roughness: 0.22});
const gold = metal({specular: metals.gold, roughness: 0.14});

// Replace the darkest fibers with gold, following the grain around the rim.
const darkFibers = glsl`(${grain.color}).r < ${threshold}`;
const inlay = wood.where(darkFibers, gold);
const cup = profile
    .arc({radius: 1.28, halfAngle: 69})
    .rotate(-90)
    .translate([0, 1.39])
    .round(0.08);
const foot = profile.circle({radius: 0.09}).translate([0.36, 0.09]);
const bowl = cup.union(foot).revolve();

export default scene({
    objects: [
        solid('plain', {
            at: [-1.34, 0, 0],
            shape: bowl,
            material: wood,
        }),
        solid('inlaid', {
            at: [1.34, 0, 0],
            shape: bowl,
            material: inlay,
        }),
    ],
    environment: studio({color: [0.065, 0.085, 0.1]}),
});
