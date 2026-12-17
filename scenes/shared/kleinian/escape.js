import {scene, solid, knob, glsl} from '../../../js/scenegen/index.js';
import {kleinianStandardBox, sphereLight, gloss, metal} from '../../../js/presets/index.js';
import {glassStudio} from '../studios/glassStudio.js';

const kleinR = knob('kleinR', {
    label: 'Klein R',
    min: 1.4,
    max: 2.2,
    step: 0.001,
    value: 1.8,
});
const kleinI = knob('kleinI', {
    label: 'Klein I',
    min: 0,
    max: 2,
    step: 0.001,
    value: 1.8,
});
const detail = knob('detail', {
    label: 'Iterations',
    type: 'int',
    min: 10,
    max: 40,
    value: 17,
});

// The log of the smallest radius reached along the orbit, used only for shading.
const radiusTrap = glsl`
    float escapeRadius(vec3 p){
        vec3 center = vec3(1.0, 0.96, 0.0);
        vec2 mu = vec2(-${kleinI}, ${kleinR});
        vec3 z = p/1.1 + vec3(0.9, 0.8, 0);
        vec3 prev = z + 1.0, older = z - 1.0;
        z = center + 0.64*opInvert(z - center);
        float least = 1e20;
        for(int i = 0; i < ${detail}; i++){
            z = kleinianCell(z, mu, vec2(1));
            if(z.y >= kleinianWall(z.x, mu, 1.0)) z = vec3(mu, 0) - z;
            z = opInvert(z)*vec3(1, -1, -1) + vec3(mu, 0);
            least = min(least, dot(z, z));
            if(dot(z - older, z - older) < 1e-5) break;
            older = prev;
            prev = z;
        }
        return 0.5*log(max(least, 1e-20));
    }
`;

const original = gloss({
    diffuse: glsl`clamp(mix(vec3(1), vec3(0.88, 0.56, 0.24), escapeRadius(q)), 0.0, 1.0)`,
    gloss: 0.15,
    roughness: 0.01,
});
const gold = metal({specular: [1, 0.68, 0.27], gloss: 0.84, roughness: 0.17});
const mineral = gloss({
    diffuse: glsl`mix(
        vec3(0.006, 0.028, 0.12),
        vec3(0.01, 0.38, 0.27),
        smoothstep(0.04, 0.58, orbitTrapData.y)
    )`,
    gloss: 0.12,
    roughness: 0.21,
}).where(glsl`abs(orbitTrapData.y - 0.065) < 0.018`, gold);
const porcelain = gloss({diffuse: [0.91, 0.86, 0.72], gloss: 0.08, roughness: 0.18})
    .where(
        glsl`orbitTrapData.y < 0.13`,
        gloss({diffuse: [0.006, 0.036, 0.25], gloss: 0.1, roughness: 0.21}),
    );
const metals = metal({specular: [0.8, 0.89, 0.98], gloss: 0.8, roughness: 0.24})
    .where(glsl`orbitTrapData.y < 0.15`, gold)
    .where(
        glsl`orbitTrapData.y < 0.035`,
        gloss({diffuse: [0.006, 0.014, 0.029], gloss: 0.16, roughness: 0.24}),
    );

// One Kleinian limit set in a choice of four finishes.
export function study(finish){
    const historic = finish === 'original';
    return scene({
        objects: [
            solid('klein', {
                shape: kleinianStandardBox({kleinR, kleinI, iterations: detail, offset: [0.9, 0.8, 0]}),
                material: {original, mineral, porcelain, metals}[finish],
            }),
        ],
        ...(historic ? {
            lights: [sphereLight({at: [6, 6, -4], radius: 0.9, color: [1, 0.92, 0.8], power: 26})],
            sky: {type: 'gradient', top: [0.42, 0.46, 0.55], bottom: [0.06, 0.04, 0.03]},
        } : {
            environment: glassStudio({glow: [0.34, 0.15, 0.046], center: [-2, -1]}),
        }),
        glsl: historic ? [radiusTrap] : [],
        march: {epsilon: 0.000085, normalEpsilon: historic ? 0.00001 : 0.00014, maxSteps: 480},
    });
}
