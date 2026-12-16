// Two lines on the Clebsch cubic and their coordinate permutations.
function orbit(point, dir){
    return ['xyz', 'yzx', 'zxy', 'xzy', 'zyx', 'yxz'].map(order => {
        const permute = v => [...order].map(axis => v['xyz'.indexOf(axis)]);
        return {point: permute(point), dir: permute(dir)};
    });
}
const a = orbit([-0.0466437, 0.0530239, 0.0712889], [0.3573371, 0.8460959, -0.3955147]);
const b = orbit([-0.0414909, -0.0059636, 0.1088719], [0.9335185, -0.0678811, 0.3520445]);

// Each row is skew. A line misses just its partner in the opposite row.
export const upper = [a[0], a[1], a[2], b[3], b[4], b[5]];
export const lower = [b[2], b[0], b[1], a[5], a[3], a[4]];

// Project both lines perpendicular to the second direction and solve
// for the parameter t of the crossing on the first line.
const dot = (a, b) => a.reduce((sum, x, i) => sum + x*b[i], 0);
export function crossing({point: p, dir: u}, {point: q, dir: v}){
    const scale = dot(u, v) / dot(v, v);
    const normal = u.map((x, i) => x - scale*v[i]);
    const t = dot(q.map((x, i) => x - p[i]), normal) / dot(u, normal);
    return p.map((x, i) => x + t*u[i]);
}
