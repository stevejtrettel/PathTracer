import {scene} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import {spatialOrbit} from '../../shared/inversions/spatialOrbit.js';

const count = 18;
const step = 2 * Math.PI / count;

// The two circle radii satisfy a² + b² = 1 on the unit 3-sphere.
const b = 0.5;
const a = Math.sqrt(1 - b * b);

// Each ball spans half the angle between successive centers.
const neighborDot = a * a * Math.cos(2 * step) + b * b * Math.cos(3 * step);
const r = Math.acos(neighborDot) / 2;
const scale = 0.48;

const balls = [];
for (let i = 0; i < count; i++) {
    const t = i * step;
    const x = -a * Math.sin(2 * t);
    const y = -a * Math.cos(2 * t);
    const z = b * Math.sin(3 * t);
    const w = b * Math.cos(3 * t);

    // Stereographic projection of the ball from the north pole.
    const k = scale / (Math.cos(r) - w);
    balls.push([k * x, k * y, k * z, k * Math.sin(r)]);
}

export default scene({
    objects: [
        spatialOrbit({
            balls,
            radiusScale: 1,
            depth: 1,
            necklace: true,
            base: gloss({diffuse: [0.01, 0.09, 0.122], gloss: 0.105, roughness: 0.15}),
            accent: metal({specular: metals.gold, roughness: 0.26}),
        }),
    ],
    ...studio({floor: -1.52, color: [0.021, 0.029, 0.043]}),
    march: {epsilon: 0.00001, normalEpsilon: 0.000022, maxSteps: 750},
});
