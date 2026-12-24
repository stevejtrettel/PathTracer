import {trace, glsl} from '../../../js/scenegen/index.js';
import {gloss, walnut, quadLight, pointCloudDistance} from '../../../js/presets/index.js';
import {barRoom, polish} from './bar.js';

// The little points on the far wall become discs through the open lens.
const lamps = pointCloudDistance('barLamps', [
    [-5.55, 1.45, -11], [-4.94, 1.8, -11], [-3.8, 2.25, -11],
    [2.45, 2.06, -11], [3.35, 1.63, -11], [3.95, 1.76, -11],
]);
const glow = glsl`vec3(0.007, 0.045, 0.062)*(0.28 + 0.72*exp(-0.42*p.y))
    + vec3(6., 2.76, 0.57)*(1. - smoothstep(0.074, 0.09, ${lamps}(p)))`;

// Replace 1/d by V(d) = 1/d - 3/(2R) + d²/(2R³) up to radius R.
// Clamping r = d/R at 1 gives zero beyond R. Since V(R) = V′(R) = 0,
// the index and its slope match air once all the fields have ended.
// The correction also changes bending inside R, even near the shadow.
export const cocktailBar = {
    glsl: [glsl`
        float potential(vec3 p, float radius) {
            float r = min(length(p)/radius, 1.0);
            return (1.0/max(r, 1e-4) - 1.5 + 0.5*r*r)/radius;
        }
    `],
    lights: [
        trace.quad('backdrop', {
            at: [0, 5, -11],
            u: [12, 0, 0],
            v: [0, 5, 0],
            material: gloss({diffuse: [0, 0, 0], gloss: 0, emit: glow}),
        }),
        quadLight({
            name: 'edge',
            at: [-5.45, 2.3, -3.05],
            u: [0, 2.2, 0],
            v: [0, 0, 0.8],
            color: [0.52, 0.8, 1],
            power: 7,
        }),
        quadLight({
            name: 'key',
            at: [-4.8, 2.6, 1.3],
            u: [0, 2.45, 0],
            v: [0, 0, 0.44],
            color: [1, 0.86, 0.68],
            power: 8,
        }),
        quadLight({
            name: 'strip',
            at: [5.5, 2.4, 0.5],
            u: [0, 2.3, 0],
            v: [0, 0, 0.31],
            color: [0.74, 0.88, 1],
            power: 9,
        }),
        quadLight({
            name: 'back',
            at: [0.3, 4.4, -3.5],
            u: [2.2, 0, 0],
            v: [0, 0, 0.68],
            color: [1, 0.69, 0.43],
            power: 11,
        }),
    ],
    environment: barRoom(0.38, walnut({
        point: glsl`p`,
        scale: 2.6,
        figure: 0.48,
        pigment: [0.56, 0.61, 0.68],
        gloss: 0.16,
        roughness: polish,
    })),
    march: {epsilon: 0.00011, maxSteps: 650},
};
