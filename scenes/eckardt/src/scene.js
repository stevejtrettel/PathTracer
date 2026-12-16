import {scene, group, solid, surface, variety, lib, glsl} from '../../../js/scenegen/index.js';
import {glass, gloss, metal, metals, portraitStudio} from '../../../js/presets/index.js';

// Clebsch diagonal cubic: sum X_i = sum X_i^3 = 0. Use the affine chart
// X4 = z+1, X5 = z-1 and Xi = Ai - 2z/3 for i = 1,2,3, where the Ai
// are three linear forms in the xy plane, 120 degrees apart, summing to zero.
// At [0:0:0:1:-1] the tangent plane z=0 cuts out 3 A1 A2 A3 = 0.
const cubic = variety(glsl`
    vec3 scale = vec3(2.55, 2.55, 2.30);
    vec3 v = p * scale;
    float x = v.x, y = v.y, z = v.z;
    float r2 = x*x + y*y;
    float f = y*(y*y-3.0*x*x)/sqrt(6.0) + z*(6.0-2.0*r2 + (10.0/9.0)*z*z);
    vec3 grad = vec3(-6.0*x*y/sqrt(6.0) - 4.0*x*z,
                      3.0*(y*y-x*x)/sqrt(6.0) - 4.0*y*z,
                      6.0-2.0*r2 + (10.0/3.0)*z*z);
    return vec4(grad * scale, f);
`);

// On z=0 the section is y(y²-3x²)=0 and the gradient at the origin
// points along +Z. These lines are spaced by 60 degrees.
const lines = [0, 1, 2].map(i => {
    const angle = i*Math.PI/3;
    return lib.line({point: [0, 0, 0], dir: [Math.cos(angle), Math.sin(angle), 0], radius: 0.012});
}).reduce((a, b) => a.union(b));

const emerald = gloss({diffuse: [0.005, 0.145, 0.099], gloss: 0.067, roughness: 0.26});
const cut = lib.ball({radius: 0.69});
const model = group('model', [
    surface('clebsch', {
        shape: cubic, clip: cut,
        front: emerald, back: emerald,
    }),
    solid('disk', {
        shape: lib.cylinder({radius: 0.82, halfHeight: 0.010, rounding: 0.007}),
        material: glass({ior: 1.45, roughness: 0.006}),
    }).rotateX(90),
    solid('lines', {
        shape: lines, clip: cut,
        material: metal({specular: metals.gold, gloss: 0.65, roughness: 0.16}),
    }),
    solid('pin', {
        shape: lib.ball({radius: 0.044}),
        material: metal({specular: metals.silver, gloss: 0.83, roughness: 0.13}),
    }),
]);

export default scene({
    objects: [model.rotateX(143).rotateZ(-22)],
    environment: portraitStudio({size: 0.8, color: [0.032, 0.042, 0.064], key: 7}),
    march: {epsilon: 0.000035, maxSteps: 600},
});
