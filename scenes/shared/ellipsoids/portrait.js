import {scene, solid, shapes, lib, knob, glsl} from '../../../js/scenegen/index.js';
import {gloss, metal, quadLight} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';

// An ellipsoid inverted in the unit sphere has polar radius |direction/radii|.
// Bound the radial residual using the smallest possible radius along
// a segment to the surface and the Lipschitz constant of that radius.
const {invertedOval} = shapes(`
    float invertedOvalDistance(vec3 p, vec3 radii){
        float r = length(p);
        float inner = 1.0/radii.x;
        if(r < 0.5*inner) return r - inner;
        return (r - length(p/r/radii))/(1.0 + 1.0/(radii.z*min(r, inner)));
    }
`);

// A porcelain ellipsoid, or its inversion, with its lines of curvature in gold.
export function ellipsoidPortrait(count, cross, angle, inverted = false){
    const axes = inverted ? [2.4, 1.2, 0.65] : [1.7, 1.32, 0.94];
    const lines = knob('lines', {
        label: 'Curves per quadrant',
        type: 'int',
        min: 2,
        max: 42,
        value: count,
    });
    const weave = knob('weave', {
        label: 'Second family',
        type: 'bool',
        value: cross,
    });
    const studio = glassStudio({glow: [0.25, 0.105, 0.036], center: [-2, -1]});
    studio.lights.push(quadLight({
        name: 'fill',
        at: [1, 1, 8],
        u: [2.4, 0, -0.3],
        v: [0, 1.6, 0],
        color: [1, 0.95, 0.88],
        power: 2,
    }));
    const gold = metal({specular: [1, 0.68, 0.26], gloss: 0.71, roughness: 0.22});

    return scene({
        glsl: [glsl`
            // On the unit sphere the two confocal coordinates, shifted
            // by b², have sum t and product -D E y². Their level curves
            // on the ellipsoid follow the two principal directions.
            vec3 confocal(vec3 q){
                vec3 r = ${axes};
                vec3 p = normalize(q/r);
                float D = r.x*r.x - r.y*r.y, E = r.y*r.y - r.z*r.z;
                float t = D*(1.0 - p.x*p.x) - E*(1.0 - p.z*p.z);
                float gap = length(vec2(t, 2.0*sqrt(D*E)*p.y));
                vec2 roots = 0.5*vec2(gap + t, gap - t)/vec2(D, E);
                vec2 uv = asin(sqrt(clamp(roots, 0.0, 1.0)))*(2.0/PI);
                return vec3(uv*float(${lines}), 2.0*gap/(D + E));
            }

            bool gilt(vec3 c){
                vec2 d = abs(fract(c.xy) - 0.5);
                float w = 0.047/max(0.42, sqrt(c.z));
                return d.x < w || (${weave} && d.y < 0.68*w) || c.z < 0.032;
            }

            vec3 dye(vec3 c){
                float f = 0.5 + 0.5*cos(PI*floor(c.x + 0.5));
                return mix(
                    vec3(0.016, 0.36, 0.31),
                    vec3(0.003, 0.023, 0.066),
                    smoothstep(0.0, 1.25, c.z)
                )*(0.72 + 0.28*f);
            }
        `],
        objects: [
            solid('porcelain', {
                shape: inverted ? invertedOval({radii: axes}) : lib.ellipsoid({radii: axes}),
                rotate: {axis: inverted ? [0, 1, 0] : [0, 0, 1], angle},
                material: gloss({
                    diffuse: glsl`dye(confocal(q))`,
                    gloss: 0.055,
                    roughness: 0.26,
                })
                    .where(glsl`gilt(confocal(q))`, gold),
            }),
        ],
        environment: studio,
        march: {epsilon: 0.000008, normalEpsilon: 0.000015, maxSteps: 240},
    });
}
