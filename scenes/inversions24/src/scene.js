import {scene} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, sphereLight} from '../../../js/presets/index.js';
import {spatialOrbit} from '../../shared/inversions/spatialOrbit.js';

// Project caps of angular radius pi/6 centered at the 24-cell vertices.
// The stereographic pole lies in a gap. Scale all coordinates by 1/5.
const balls = [];
for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
        for (const a of [-1, 1]) {
            for (const b of [-1, 1]) {
                const v = [0, 0, 0, 0];
                v[i] = a*Math.SQRT1_2;
                v[j] = b*Math.SQRT1_2;
                const k = 0.2/(Math.sqrt(3)/2 - v[3]);
                balls.push([k*v[0], k*v[1], k*v[2], 0.5*k]);
            }
        }
    }
}

export default scene({
    objects: [
        spatialOrbit({
            balls,
            radiusScale: 0.976,
            depth: 4,
            band: true,
            base: gloss({diffuse: [0.67, 0.67, 0.61], gloss: 0.09, roughness: 0.18}),
            accent: metal({specular: metals.copper, roughness: 0.23}),
        }),
    ],
    lights: [
        sphereLight({
            at: [-0.035, 0.034, 0.02],
            radius: 0.014,
            power: 28,
            color: [1, 0.84, 0.65],
        }),
        sphereLight({
            at: [0.054, 0.012, 0.015],
            radius: 0.013,
            power: 19,
            color: [0.48, 0.74, 1],
        }),
    ],
    sky: {type: 'gradient', top: [0.058, 0.093, 0.155], bottom: [0.012, 0.022, 0.045]},
    march: {epsilon: 0.000004, normalEpsilon: 0.000009, maxSteps: 800},
});
