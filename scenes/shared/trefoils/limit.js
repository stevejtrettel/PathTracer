import {scene} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import {spatialOrbit} from '../inversions/spatialOrbit.js';

// Balls centered on a trefoil knot, each tangent to its two neighbors.
// For an odd cycle r_i + r_(i+1) = edge_i has a unique solution.
function necklace(count){
    const point = t => [
        (Math.sin(t) + 2.0*Math.sin(2*t))/3.0,
        (Math.cos(t) - 2.0*Math.cos(2*t))/3.0,
        -0.41*Math.sin(3*t),
    ];
    const gap = (p, q) => Math.hypot(...p.map((x, i) => x - q[i]));
    const pts = Array.from({length: count}, (_, i) => point(i*2*Math.PI/count));
    const edges = pts.map((p, i) => gap(p, pts[(i + 1)%count]));
    const radii = edges.map((_, i) => edges.reduce((s, e, j) => s + (-1)**j*edges[(i + j)%count], 0)/2);
    return pts.map((p, i) => [...p, radii[i]]);
}

// The centers of equal balls tangent to the pair p,q lie on a circle
// perpendicular to pq. Fix the phase with the plane through p,q and 0.
function satellites(chain){
    const balls = chain.slice();
    const unit = p => p.map(x => x/Math.hypot(...p));
    for(const [i, p] of chain.entries()){
        const q = chain[(i + 1)%chain.length];
        const u = unit(q.slice(0, 3).map((x, j) => x - p[j]));
        const normal = unit([
            u[1]*p[2] - u[2]*p[1],
            u[2]*p[0] - u[0]*p[2],
            u[0]*p[1] - u[1]*p[0],
        ]);
        const radial = normal.map((_, j) => (
            u[(j + 1)%3]*normal[(j + 2)%3] - u[(j + 2)%3]*normal[(j + 1)%3]
        ));
        const r = 0.27*Math.min(p[3], q[3]);
        const along = p[3] + r*(p[3] - q[3])/(p[3] + q[3]);
        const h = Math.sqrt((p[3] + r)**2 - along**2);
        for(let k = 0; k < 8; k++){
            const a = k*Math.PI/4 + Math.PI/8;
            const direction = normal.map((x, j) => x*Math.cos(a) + radial[j]*Math.sin(a));
            const c = u.map((x, j) => p[j] + along*x + h*direction[j]);
            balls.push([...c, r]);
        }
    }
    return balls;
}

export const trefoilLimit = scene({
    objects: [
        spatialOrbit({
            balls: satellites(necklace(27)),
            depth: 2,
            ringSize: 8,
            base: gloss({diffuse: [0.027, 0.098, 0.144], gloss: 0.105, roughness: 0.15}),
            accent: metal({specular: metals.gold, roughness: 0.26}),
        }).rotateZ(4),
    ],
    ...studio({floor: -1.28, color: [0.021, 0.029, 0.043]}),
    march: {epsilon: 0.00001, normalEpsilon: 0.000022, maxSteps: 750},
});
