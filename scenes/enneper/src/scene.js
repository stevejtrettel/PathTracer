import {scene, surface, lib, variety, glsl, knob} from '../../../js/scenegen/index.js';
import {gloss, portraitStudio} from '../../../js/presets/index.js';

const radius = knob('radius', {label: 'Cut radius', min: 1, max: 5, step: 0.01, value: 1.94});

// The degree-nine polynomial has zero gradient on both diagonals in z = 0.
// Instead recover t from t(1+t/3)^2 = x²+y²+4z²/3. Substituting T=t+2
// gives T³−3T = 2+9(x²+y²+4z²/3). Use the unique nonnegative t.
// Then x²−y² = z((1+t/3)(1−t)+4z²/9). Differentiate before marching.
const enneper = variety(glsl`
    // Keep the crop fixed as the first double curves enter at radius 3.
    float scale = ${radius}/1.94;
    vec3 q = p*scale;
    float z2 = q.z*q.z;
    float r2 = dot(q.xy,q.xy) + 4.0*z2/3.0;
    float t = 2.0*cosh(acosh(1.0+4.5*r2)/3.0)-2.0;
    float a = 1.0+t/3.0;
    float b = a*(1.0-t)+4.0*z2/9.0;
    float f = q.z*b - q.x*q.x + q.y*q.y;
    float k = -2.0*q.z/(3.0*a);
    vec3 grad = vec3(2.0*q.x*(k-1.0), 2.0*q.y*(k+1.0),
                     b + 8.0*q.z*(q.z/9.0+k/3.0));
    return vec4(grad*scale, f);
`);

// At a double curve the implicit normal reverses along a smooth sheet.
// Keep the glaze continuous across it. The sign switches at 2|z| = t+3,
// equivalently 8 z² (|z|−3) = 9 (x²+y²) in unscaled coordinates.
const reverse = glsl`8.0*q.z*q.z*(abs(q.z)*${radius}/1.94-3.0) > 9.0*dot(q.xy,q.xy)`;
const red = gloss({diffuse: [0.64, 0.021, 0.009], gloss: 0.14, roughness: 0.18});
const ivory = gloss({diffuse: [0.88, 0.78, 0.65], gloss: 0.1, roughness: 0.2});

export default scene({
    objects: [
        surface('enneper', {
            shape: enneper.rotate([0, 0, 1], 20),
            clip: lib.ball({radius: 1.94}),
            rotate: {axis: [1, 0.18, 0], angle: -45},
            front: red.where(reverse, ivory),
            back: ivory.where(reverse, red),
        }),
    ],
    environment: portraitStudio({size: 2, color: [0.048, 0.025, 0.023]}),
    march: {epsilon: 0.00003, maxSteps: 900},
});
