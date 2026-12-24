import {scene, solid, lib, honeycomb, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const thickness = knob('thickness', {
    label: 'Half wall thickness',
    min: 0.018,
    max: 0.16,
    value: 0.048,
});

const radius = 0.968;
const walls = honeycomb([5, 3, 5], {cut: radius}).skeleton({faces: thickness})
    .rotateX(38)
    .rotateY(-26);

// Remove the wedge z ≥ |x| and gild the two cut faces.
const s = Math.SQRT1_2;
const wedge = lib.halfSpace({normal: [s, 0, -s]})
    .intersect(lib.halfSpace({normal: [-s, 0, -s]}));
const stone = gloss({diffuse: [0.84, 0.79, 0.67], gloss: 0.08, roughness: 0.26});
const glaze = gloss({diffuse: [0.025, 0.19, 0.165], gloss: 0.12, roughness: 0.26});
const gold = metal({specular: metals.gold, roughness: 0.24});

export default scene({
    objects: [
        solid('section', {
            shape: walls.subtract(wedge),
            material: stone
                .where(glsl`length(q) > 0.958`, glaze)
                .where(glsl`q.z >= abs(q.x) - 0.00009`, gold),
        }),
    ],
    ...studio({floor: -radius, color: [0.029, 0.037, 0.05]}),
    march: {epsilon: 0.000009, normalEpsilon: 0.000018, maxSteps: 600},
});
