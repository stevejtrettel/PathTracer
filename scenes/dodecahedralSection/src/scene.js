import {scene, solid, lib, honeycomb, knob, glsl} from '../../../js/scenegen/index.js';
import {marble, metal, metals, studio} from '../../../js/presets/index.js';

const thickness = knob('thickness', {
    label: 'Half wall thickness',
    min: 0.018,
    max: 0.16,
    value: 0.073,
});
const radius = 0.956;
const walls = honeycomb([5, 3, 5], {cut: radius}).skeleton({faces: thickness})
    .rotateX(21).rotateY(13);
const s = Math.SQRT1_2;
const wedge = lib.halfSpace({normal: [s, 0, -s]}).intersect(lib.halfSpace({normal: [-s, 0, -s]}));
const stone = marble({scale: 1.2, width: 0.019, roughness: 0.22});
const gold = metal({specular: metals.gold, roughness: 0.24});

export default scene({
    objects: [
        solid('section', {
            shape: walls.subtract(wedge),
            material: stone.where(glsl`q.z >= abs(q.x) - 0.00009`, gold),
        }),
    ],
    ...studio({floor: -radius, color: [0.029, 0.037, 0.05]}),
    march: {epsilon: 0.000014, normalEpsilon: 0.000028, maxSteps: 600},
});
