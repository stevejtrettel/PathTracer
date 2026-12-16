import {scene, group, solid, surface, formulas, lib} from '../../../js/scenegen/index.js';
import {glass, gloss, portraitStudio} from '../../../js/presets/index.js';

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

// Keep the color with the geometry as the two finishes trade places.
const cut = lib.ball({radius: 0.74});
const scale = 0.315;
function sculpture(shape, diffuse, tint){
    return {
        shape: shape.scale(scale),
        porcelain: gloss({diffuse, gloss: 0.082, roughness: 0.23}),
        crystal: glass({ior: 1.42, roughness: 0.008, tint, depth: 0.032}),
    };
}

const amber = sculpture(clebsch(), [0.54, 0.155, 0.032], [1, 0.70, 0.37]);
const sapphire = sculpture(hessian(), [0.032, 0.19, 0.55], [0.32, 0.61, 1]);

function portrait(name, opaque, transparent, x){
    // Aim each copy toward the lens so the pair has the same apparent pose.
    const yaw = -Math.atan(x / 9) * 180 / Math.PI;
    return group(name, [
        surface(name + 'Porcelain', {
            shape: opaque.shape, clip: cut,
            front: opaque.porcelain, back: opaque.porcelain,
        }),
        solid(name + 'Glass', {
            shape: transparent.shape.shell(0.0025).intersect(cut),
            material: transparent.crystal,
        }),
    ]).rotateZ(36).rotateX(66).rotateZ(-22).rotateY(yaw).translate([x, 0, 0]);
}

export default scene({
    objects: [
        portrait('left', amber, sapphire, -0.83),
        portrait('right', sapphire, amber, 0.83),
    ],
    environment: portraitStudio({size: 0.95, color: [0.085, 0.088, 0.112], key: 7}),
    march: {epsilon: 0.00004, maxSteps: 720},
});
