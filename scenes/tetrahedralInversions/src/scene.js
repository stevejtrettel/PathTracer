import {scene} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import {spatialOrbit} from '../../shared/inversions/spatialOrbit.js';

// Four mutually tangent balls at the corners of a regular tetrahedron,
// and the small ball that fits between them.
const r = Math.sqrt(2/3);
const balls = [[0, 0, 0, 1 - r], [0, 0, -1, r]];
for (let i = 0; i < 3; i++) {
    const a = i*2*Math.PI/3;
    balls.push([Math.sin(a)*Math.sqrt(8)/3, Math.cos(a)*Math.sqrt(8)/3, 1/3, r]);
}

export default scene({
    objects: [
        spatialOrbit({
            balls,
            radiusScale: 0.9985,
            depth: 4,
            base: gloss({diffuse: [0.012, 0.155, 0.145], gloss: 0.086, roughness: 0.135}),
            accent: metal({specular: metals.copper, roughness: 0.24}),
        }).rotateY(5).rotateX(3),
    ],
    ...studio({floor: -1.84, color: [0.032, 0.034, 0.039]}),
    march: {epsilon: 0.00001, normalEpsilon: 0.000022, maxSteps: 800},
});
