import {scene} from '../../../js/scenegen/index.js';
import {gloss, metal, metals, studio} from '../../../js/presets/index.js';
import {spatialOrbit} from '../inversions/spatialOrbit.js';

const count = 27;
const step = 2 * Math.PI / count;

// On the (2, 3) trefoil in S³, consecutive samples have the same dot product.
// Each ball reaches halfway along the great circle to its neighbor.
const neighborDot = (Math.cos(2 * step) + Math.cos(3 * step)) / 2;
const r = Math.acos(neighborDot) / 2;
const scale = 0.4;

const balls = [];
for (let i = 0; i < count; i++) {
    const t = i * step;
    const x = Math.sin(2 * t) / Math.SQRT2;
    const y = Math.cos(2 * t) / Math.SQRT2;
    const z = Math.sin(3 * t) / Math.SQRT2;
    const w = Math.cos(3 * t) / Math.SQRT2;

    // Project the cap boundary P · (x, y, z, w) = cos(r) from the north pole.
    // The center and radius of the projected sphere share the same denominator.
    const k = scale / (Math.cos(r) - w);
    balls.push([k * x, k * y, k * z, k * Math.sin(r)]);
}

function cross([x, y, z], [a, b, c]) {
    return [y * c - z * b, z * a - x * c, x * b - y * a];
}

function unit(v) {
    const length = Math.hypot(...v);
    return v.map(x => x / length);
}

// At each join, eight smaller balls touch both neighbors. Their centers
// lie on a circle perpendicular to the line between the two large centers.
const mirrors = [...balls];
const ringSize = 8;
for (let i = 0; i < count; i++) {
    const p = balls[i];
    const q = balls[(i + 1) % count];
    const axis = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
    const u = unit(cross(axis, p));
    const v = cross(axis, u);

    // A satellite center is P + r from p and Q + r from q.
    // Subtract the two squared distances to find its position along the axis.
    const P = p[3];
    const Q = q[3];
    const r = 0.27 * Math.min(P, Q);
    const along = P + r * (P - Q) / (P + Q);
    const radius = Math.sqrt((P + r) ** 2 - along ** 2);
    for (let k = 0; k < ringSize; k++) {
        const angle = (k + 0.5) * 2 * Math.PI / ringSize;
        const direction = u.map((x, j) => x * Math.cos(angle) + v[j] * Math.sin(angle));
        const center = axis.map((x, j) => p[j] + along * x + radius * direction[j]);
        mirrors.push([...center, r]);
    }
}

export const trefoilLimit = scene({
    objects: [
        spatialOrbit({
            balls: mirrors,
            radiusScale: 1,
            depth: 2,
            ringSize,
            base: gloss({diffuse: [0.027, 0.098, 0.144], gloss: 0.105, roughness: 0.15}),
            accent: metal({specular: metals.gold, roughness: 0.26}),
        }).rotateZ(4),
    ],
    ...studio({floor: -1.28, color: [0.021, 0.029, 0.043]}),
    march: {epsilon: 0.00001, normalEpsilon: 0.000022, maxSteps: 750},
});
