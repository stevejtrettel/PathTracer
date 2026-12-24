import {scene, solid, shapes, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, windowRoom, marble} from '../../../js/presets/index.js';

const bend = knob('bend', {label: 'Bend in degrees', min: 0, max: 350, step: 1, value: 242});
const {rolledSheet} = shapes(`
    // The middle surface has width 4 at every bend.
    float rolledSheetDistance(vec3 p, float degreesBent){
        float a = radians(degreesBent)*0.5;
        vec2 delta = vec2(max(abs(p.x) - 2.0, 0.0), p.z);
        if(a > 0.0001){
            float r = 2.0/a;
            vec2 v = vec2(abs(p.x), p.z + r*cos(0.5*a));
            float t = min(a, atan(v.x, v.y));
            delta = v - r*vec2(sin(t), cos(t));
        }
        return max(length(delta) - 0.028, abs(p.y) - 1.0);
    }
`);

export default scene({
    glsl: [glsl`
        vec2 unroll(vec3 p){
            float a = radians(${bend})*0.5;
            if(a <= 0.0001) return p.xy;
            float r = 2.0/a;
            return vec2(r*atan(p.x, p.z + r*cos(0.5*a)), p.y);
        }
        vec3 tileColor(vec2 uv){
            vec2 cell = floor(uv*4.0);
            float k = mod(cell.x + cell.y, 2.0);
            vec2 d = fract(uv*4.0) - k;
            float band = abs(length(d) - 0.5);
            return band < 0.18 ? vec3(0.009, 0.18, 0.34) : vec3(0.84, 0.74, 0.53);
        }
        bool seam(vec2 uv){
            return max(abs(uv.x) - 2.0, abs(uv.y) - 1.0) > -0.036 ||
                abs(length(uv) - 0.78) < 0.019 ||
                min(abs(uv.x - uv.y), abs(uv.x + uv.y)) < 0.012;
        }
    `],
    objects: [
        solid('sheet', {
            at: [0, 1, 0],
            shape: rolledSheet({degreesBent: bend}),
            material: gloss({diffuse: glsl`tileColor(unroll(q))`, roughness: 0.22})
                .where(glsl`seam(unroll(q))`, metal({specular: metals.gold, roughness: 0.24})),
        }),
    ],
    environment: windowRoom({table: marble({scale: 1.8}), size: 1.55, power: 7}),
    march: {maxSteps: 320, epsilon: 0.00003},
});
