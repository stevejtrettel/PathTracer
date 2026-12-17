// Balls centered on a trefoil knot, each tangent to its two neighbors.
// For an odd cycle r_i + r_(i+1) = edge_i has a unique solution.
function necklace(count){
    const point = t => [
        (Math.sin(t) + 2*Math.sin(2*t))/3,
        (Math.cos(t) - 2*Math.cos(2*t))/3,
        -0.41*Math.sin(3*t),
    ];
    const gap = (p, q) => Math.hypot(...p.map((x, i) => x - q[i]));
    const pts = Array.from({length: count}, (_, i) => point(i*2*Math.PI/count));
    const edges = pts.map((p, i) => gap(p, pts[(i + 1)%count]));
    const radii = edges.map((_, i) => edges.reduce((s, e, j) => s + (-1)**j*edges[(i + j)%count], 0)/2);
    return pts.map((p, i) => [...p, radii[i]]);
}

export const balls = necklace(27);

// The point where each ball touches the next.
export const contacts = balls.map((p, i) => {
    const q = balls[(i + 1)%balls.length];
    return p.slice(0, 3).map((v, k) => v + (q[k] - v)*p[3]/(p[3] + q[3]));
});
