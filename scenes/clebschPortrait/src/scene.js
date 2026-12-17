import {scene, group, solid, surface, formulas, lib, glsl} from '../../../js/scenegen/index.js';
import {glass, gloss, portraitStudio, metal, metals} from '../../../js/presets/index.js';

// The Eckardt portrait's affine chart on sum Xi = 0, with X4, X5 = z ± 1.
// The homogeneous Hessian determinant of sum Xi^3 is proportional to
// the fourth elementary symmetric polynomial in the five Xi.
const {clebsch, hessian} = formulas(`
    float clebsch(float x, float y, float z){
        float r2 = x*x + y*y;
        float t = y*(y*y - 3.0*x*x)/sqrt(6.0);
        return t + z*(6.0 - 2.0*r2 + (10.0/9.0)*z*z);
    }
    float hessian(float x, float y, float z){
        float r2 = x*x + y*y;
        float t = y*(y*y - 3.0*x*x)/sqrt(6.0);
        return 2.0*z*t/3.0 + r2*(0.5 + z*z/6.0) + z*z*(20.0*z*z/27.0 - 4.0/3.0);
    }
`);

const cut = lib.ball({radius: 1.26});
const scale = 0.535;
const gold = metal({specular: metals.gold, roughness: 0.22});
const ivory = gloss({diffuse: [0.86, 0.78, 0.63], gloss: 0.115, roughness: 0.2})
    .where(glsl`length(q) > 1.24`, gold);
const blue = glass({ior: 1.46, tint: [0.075, 0.54, 0.68], depth: 0.056, roughness: 0.009});

export default scene({
    objects: [
        group('pair', [
            surface('cubic', {
                shape: clebsch().scale(scale),
                clip: cut,
                front: ivory,
                back: ivory,
            }),
            solid('quartic', {
                shape: hessian().scale(scale).shell(0.017).intersect(cut),
                material: blue,
            }),
        ]).rotateZ(13).rotateX(49).rotateZ(-35),
    ],
    environment: portraitStudio({size: 1.38, color: [0.039, 0.051, 0.075], key: 6}),
    march: {epsilon: 0.000035, maxSteps: 810},
});
