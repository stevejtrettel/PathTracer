// Generates the table of starting guesses the Costa surface shape uses,
// glsl/library/shapes/sdf/topology/costaSeeds.glsl, and checks the
// parametrization behind it.
// Run with node scripts/costa-seeds.mjs to compare the tracked file with a
// fresh table, or add --write to replace it.
import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// Gray's square-lattice parametrization, in theta functions.
// https://mathworld.wolfram.com/CostaSurface.html (1)-(6)
// The ratio (wp-e)/(wp+e) is (theta2/theta4)^2.
// Fold the two horizontal coordinates by reflection. Swapping u and v
// exchanges the horizontal axes and negates the height.
const pi = Math.PI;
const q = Math.exp(-pi);
const k = pi/(2*6.875185818020373);

function costaPoint(u, v){
    function theta(family){
        let x = 0, y = 0, dx = 0, dy = 0;
        for(let n = 0; n <= 3; n++){
            const a = pi*(2*n + (family === 4 ? 0 : 1));
            const b = family === 4 ? (n === 0 ? 1 : 2*(-1)**n*q**(n*n))
                : 2*q**((n + 0.5)**2)*(family === 1 ? (-1)**n : 1);
            const t = a*u - (family === 1 ? pi/2 : 0);
            x += b*Math.cos(t)*Math.cosh(a*v);
            y -= b*Math.sin(t)*Math.sinh(a*v);
            dx -= a*b*Math.sin(t)*Math.cosh(a*v);
            dy -= a*b*Math.cos(t)*Math.sinh(a*v);
        }
        const s = x*x + y*y;
        return [(dx*x + dy*y)/s, (dy*x - dx*y)/s, s];
    }
    const a = theta(1), b = theta(2), c = theta(4);
    return [
        (a[0] - k*(b[0] - c[0]))/2,
        -(a[1] + 2*pi*v + k*(b[1] - c[1]))/2,
        Math.sqrt(pi/8)*Math.log(b[2]/c[2]),
    ];
}

// A small table supplies only initial guesses. Each hit is evaluated
// on the smooth surface. The table has no effect on tessellation.
function costaSeeds(n, side){
    const samples = [];
    for(let i = 0; i <= 96; i++){
        for(let j = i; j <= 96; j++){
            if(i === 0 && (j === 0 || j === 96)) continue;
            const [x, y, z] = costaPoint(i/192, j/192);
            if(Math.max(x, y, z) < side + 0.7) samples.push([x, y, z, i + 128*j]);
        }
    }
    const ids = [];
    for(let k = 0; k < n; k++){
        for(let j = 0; j < n; j++){
            for(let i = 0; i < n; i++){
                const x = (i + 0.5)*side/n;
                const y = (j + 0.5)*side/n;
                const z = (k + 0.5)*side/n;
                let best = Infinity, id;
                for(const a of samples){
                    const d = (a[0] - x)**2 + (a[1] - y)**2 + (a[2] - z)**2;
                    if(d < best){
                        best = d;
                        id = a[3];
                    }
                }
                ids.push(id);
            }
        }
    }
    return ids;
}

const dot = (x, y) => x.reduce((s, t, k) => s + t*y[k], 0);
const diff = (x, y) => x.map((t, k) => t - y[k]);

function validate(ids, n){
    let worst = 0, orthogonality = 0, count = 0, symmetry = 0, harmonicity = 0;
    for(let i = 0; i <= 156; i++){
        for(let j = i; j <= 156; j++){
            if(!i && (!j || j === 156)) continue;
            const u = i/312, v = j/312;
            const p = costaPoint(u, v);
            if(Math.hypot(p[0], p[1]) > 3.12) continue;

            // The elevation changes sign under the coordinate swap. The grid
            // must wrap around the square with period one in both directions.
            const swap = costaPoint(v, u);
            const wrap = costaPoint(u - 1, v - 1);
            symmetry = Math.max(symmetry,
                Math.abs(swap[0] - p[1]), Math.abs(swap[1] - p[0]), Math.abs(swap[2] + p[2]),
                ...wrap.map((x, k) => Math.abs(x - p[k])));

            // A conformal minimal immersion is harmonic. Test its Laplacian
            // relative to the metric, with a larger step for second differences.
            const e = 1e-5;
            const left = costaPoint(u - e, v), right = costaPoint(u + e, v);
            const low = costaPoint(u, v - e), high = costaPoint(u, v + e);
            const metric = right.reduce((s, t, k) => s + (t - left[k])**2, 0)/4;
            const lap = p.map((x, k) => (left[k] + right[k] + low[k] + high[k] - 4*x)/metric);
            harmonicity = Math.max(harmonicity, Math.hypot(...lap));

            const cell = p.map(x => Math.max(0, Math.floor(x*n/3.2)));
            const id = ids[cell[0] + n*(cell[1] + n*cell[2])];
            let a = (id % 128)/192, b = (id >> 7)/192;
            const h = 1e-6;
            // Central differences give a check independent of the analytic tangents.
            for(let iter = 0; iter < 5; iter++){
                const du = diff(costaPoint(a + h, b), costaPoint(a - h, b));
                const dv = diff(costaPoint(a, b + h), costaPoint(a, b - h));
                const r = diff(p, costaPoint(a, b));
                const g = dot(du, du);
                orthogonality = Math.max(orthogonality, Math.abs(dot(du, dv)/g), Math.abs(dot(dv, dv)/g - 1));
                if(iter === 4) worst = Math.max(worst, Math.hypot(...r));
                a = Math.max(0, Math.min(0.5, a + 2*h*dot(du, r)/g));
                b = Math.max(0, Math.min(0.5, b + 2*h*dot(dv, r)/g));
            }
            count++;
        }
    }
    console.log({count, worst, orthogonality, symmetry, harmonicity});
    assert(symmetry < 1e-6 && harmonicity < 1e-4);
    assert(worst < 0.001 && orthogonality < 1e-6);
}

const n = 12;
const ids = costaSeeds(n, 3.2);
validate(ids, n);

const rows = [];
for(let i = 0; i < ids.length; i += n) rows.push('        ' + ids.slice(i, i + n).join(','));
const path = new URL('../glsl/library/shapes/sdf/topology/costaSeeds.glsl', import.meta.url);
const output = `// Generated by node scripts/costa-seeds.mjs --write.
// Each grid cell stores a starting pair of parameter indices, i + 128*j.
vec2 costaSeed(vec3 p){
    const int n = ${n};
    const int seeds[n*n*n] = int[n*n*n](
${rows.join(',\n')}
    );
    ivec3 cell = clamp(ivec3(p*(float(n)/3.2)), ivec3(0), ivec3(n-1));
    int id = seeds[cell.x + n*(cell.y + n*cell.z)];
    return vec2(id%128, id/128)/192.0;
}
`;
if(process.argv.includes('--write')) writeFileSync(path, output);
else assert.equal(readFileSync(path, 'utf8'), output, 'Run node scripts/costa-seeds.mjs --write to update the seed table');
