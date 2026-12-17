import {scene} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import {spatialOrbit} from '../../shared/inversions/spatialOrbit.js';

// Balls centered along a trefoil, each touching the next.
// For an odd cycle r_i + r_(i+1) = edge_i has a unique solution.
function necklace(count) {
    const point = t => [
        (Math.sin(t) + 2*Math.sin(2*t))/3,
        (Math.cos(t) - 2*Math.cos(2*t))/3,
        -0.41*Math.sin(3*t),
    ];
    const gap = (p, q) => Math.hypot(...p.map((x, i) => x - q[i]));
    const pts = Array.from({length: count}, (_, i) => point(i*2*Math.PI/count));
    const edges = pts.map((p, i) => gap(p, pts[(i + 1) % count]));
    const radii = edges.map((_, i) =>
        edges.reduce((s, e, j) => s + (-1)**j*edges[(i + j) % count], 0)/2);
    return pts.map((p, i) => [...p, radii[i]]);
}

export default scene({
    objects: [
        spatialOrbit({
            balls: necklace(27),
            depth: 1,
            necklace: true,
            base: gloss({diffuse: [0.01, 0.09, 0.122], gloss: 0.105, roughness: 0.15}),
            accent: metal({specular: metals.gold, roughness: 0.26}),
        }).rotateY(-6).rotateZ(9),
    ],
    ...studio({floor: -1.28, color: [0.021, 0.029, 0.043]}),
    march: {epsilon: 0.00001, normalEpsilon: 0.000022, maxSteps: 750},
});
