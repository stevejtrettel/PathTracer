import {scene, solid, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';

const angle = knob('apex', {label: 'Angle at pole', min: 24, max: 145, step: 1, value: 90});
const show = knob('arrows', {label: 'Transport arrows', type: 'bool', value: true});

export default scene({
    glsl: [glsl`
        vec3 eastAt(float a){
            return vec3(cos(a), 0.0, -sin(a));
        }
        vec3 radialAt(float a){
            return vec3(sin(a), 0.0, cos(a));
        }
        bool arrowAt(vec3 n, vec3 base, vec3 dir, float size){
            if(dot(n, base) < 0.85) return false;
            float x = dot(n, dir)/size;
            float y = abs(dot(n, cross(base, dir)))/size;
            return x >= 0.0 && x < 1.0 && y < (x < 0.63 ? 0.05 : 0.5*(1.0 - x));
        }

        // East is constant on each meridian and tangent along the equator.
        int design(vec3 n){
            float a = radians(${angle})*0.5;
            vec3 north = vec3(0, 1, 0);
            if(${show}){
                if(arrowAt(n, north, eastAt(-a), 0.31)) return 3;
                if(arrowAt(n, north, eastAt(a), 0.31)) return 4;
                for(int i = -1; i <= 1; ++i){
                    float t = float(i)*a;
                    if(arrowAt(n, radialAt(t), eastAt(t), 0.21)) return 3;
                    if(i != 0 && arrowAt(n, normalize(north + radialAt(t)), eastAt(t), 0.21)) return 3;
                }
            }
            float side = min(n.y, n.z*sin(a) - abs(n.x)*cos(a));
            if(abs(side) < 0.011) return 2;
            return side > 0.0 ? 1 : 0;
        }
    `],
    objects: [
        solid('globe', {
            at: [0, 1.42, 0],
            shape: lib.ball({radius: 1.42}),
            material: gloss({diffuse: [0.72, 0.65, 0.48], roughness: 0.28})
                .where(glsl`design(normalize(q)) == 1`, gloss({diffuse: [0.056, 0.38, 0.36]}))
                .where(glsl`design(normalize(q)) == 2`, metal({specular: metals.gold, roughness: 0.26}))
                .where(glsl`design(normalize(q)) == 3`, gloss({diffuse: [0.003, 0.009, 0.035]}))
                .where(glsl`design(normalize(q)) == 4`, gloss({diffuse: [0.84, 0.048, 0.009]})),
        }),
    ],
    environment: studio({size: 1.5, color: [0.045, 0.036, 0.052]}),
});
