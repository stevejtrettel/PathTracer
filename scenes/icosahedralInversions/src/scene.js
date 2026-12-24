import {scene} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import {spatialOrbit} from '../../shared/inversions/spatialOrbit.js';

// The outer balls have radius half the edge length of a unit icosahedron.
const r = Math.sqrt((1 - 1/Math.sqrt(5))/2);
const balls = [[0, 0, 0, 1 - r], [0, 0, 1, r], [0, 0, -1, r]];

// Alternate between the two pentagons as we go around the polar axis.
for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    balls.push([
        2 * Math.sin(a) / Math.sqrt(5),
        2 * Math.cos(a) / Math.sqrt(5),
        (-1) ** i / Math.sqrt(5),
        r,
    ]);
}

export default scene({
    objects: [
        spatialOrbit({
            balls,
            radiusScale: 0.9985,
            depth: 3,
            base: metal({specular: metals.gold, roughness: 0.24}),
            accent: gloss({diffuse: [0.009, 0.042, 0.09], gloss: 0.15, roughness: 0.155}),
        }).rotateZ(36),
    ],
    ...studio({floor: -1.55, color: [0.016, 0.024, 0.035]}),
    march: {epsilon: 0.000004, normalEpsilon: 0.000009, maxSteps: 800},
});
