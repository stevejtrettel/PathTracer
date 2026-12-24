import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {metal, metals, gloss, studio} from '../../../js/presets/index.js';

const scale = knob('scale', {
    label: 'Waist scale',
    min: 0.12,
    max: 1.4,
    value: 0.33,
});

// Shift the upper sheet of y² − x² − z² = scale² down to put its vertex at y = 0.
const shell = lib.ball({radius: 2.1}).modify(glsl`
    max(length(q.xz) - 2.0,
        0.7*(abs(q.y + ${scale} - sqrt(dot(q.xz, q.xz) + ${scale}*${scale})) - 0.032))`);
const gold = metal({specular: metals.gold, roughness: 0.23});
const glaze = gloss({
    diffuse: glsl`tileGlaze(q.xz/${scale})`, gloss: 0.09, roughness: 0.18,
}).where(glsl`length(q.xz) > 1.974 || tileLine(q.xz/${scale})`, gold);

export default scene({
    glsl: [glsl`
        // Lift directly to the unit hyperboloid, with y vertical in the studio.
        vec3 bowlPoint(vec2 u){
            return vec3(u, sqrt(1.0 + dot(u, u)));
        }
        bool tileLine(vec2 u){
            H2Triangle t = h2Triangle(7, 3, 2);
            vec3 p = h2Fold(bowlPoint(u), t);
            return min(h2LineDistance(p, t.a), h2LineDistance(p, t.b)) < 0.012
                || h2PointDistance(p, t.A) < 0.043;
        }
        vec3 tileGlaze(vec2 u){
            H2Triangle t = h2Triangle(7, 3, 2);
            float parity, crossings, radius;
            vec3 v = h2Fold(bowlPoint(u), t, parity, crossings, radius);
            vec3 jade = mix(vec3(0.004, 0.05, 0.058), vec3(0.016, 0.23, 0.21),
                0.5 + 0.5*cos(3.3*radius));
            return parity < 0.5 ? jade : vec3(0.59, 0.68, 0.58);
        }
    `],
    objects: [
        solid('bowl', {
            at: [0, 0.12, 0],
            shape: shell,
            material: glaze,
        }),
        solid('foot', {
            at: [0, 0.08, 0],
            shape: lib.cylinder({radius: 0.31, halfHeight: 0.08, rounding: 0.023}),
            material: gold,
        }),
    ],
    ...studio({size: 1.6, color: [0.21, 0.165, 0.135]}),
});
