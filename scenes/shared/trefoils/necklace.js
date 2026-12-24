const count = 27;
const step = 2 * Math.PI / count;

// On the (2, 3) trefoil in S³, consecutive samples have the same dot product.
// Each ball reaches halfway along the great circle to its neighbor.
const neighborDot = (Math.cos(2 * step) + Math.cos(3 * step)) / 2;
const r = Math.acos(neighborDot) / 2;
const scale = 0.4;

export const balls = [];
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

// The point where each ball touches the next.
export const contacts = balls.map((p, i) => {
    const q = balls[(i + 1) % count];
    return p.slice(0, 3).map((v, k) => v + (q[k] - v) * p[3] / (p[3] + q[3]));
});
