// Checks the necklace of pearls behind the wild trefoil scenes: neighbours
// touch, the others stay apart, the chain is a trefoil, and the inverted
// chords close up at every depth.
// Run with node scripts/check-wild-trefoil.mjs. No browser required.
import assert from 'node:assert/strict';
import {balls, contacts} from '../scenes/shared/trefoils/necklace.js';

const N = balls.length;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

for(const [i, p] of balls.entries()){
    assert(p[3] > 0);
    for(let j = 0; j < i; j++){
        const gap = dist(p, balls[j]) - p[3] - balls[j][3];
        if(i - j === 1 || i - j === N - 1) assert(Math.abs(gap) < 1e-12);
        else assert(gap > 0.055);
    }
}

// Check the diagram of the polygon through the centers. Inside each
// pearl its two radial segments can be straightened to the contact chord.
const sub = (p, q) => p.map((x, i) => x - q[i]);
const det = (u, v) => u[0]*v[1] - u[1]*v[0];
const crossings = [];
for(const [i, a] of balls.entries()){
    const u = sub(balls[(i + 1) % N], a);
    for(let j = i + 2; j < N && j - i < N - 1; j++){
        const b = balls[j];
        const v = sub(balls[(j + 1) % N], b);
        const w = sub(b, a);
        const d = det(u, v);
        if(Math.abs(d) < 1e-12){
            assert(Math.abs(det(w, u)) > 1e-10);
            continue;
        }
        const s = det(w, v)/d;
        const t = det(w, u)/d;
        if(Math.min(s, t) < 0 || Math.max(s, t) > 1) continue;
        assert(Math.min(s, t, 1 - s, 1 - t) > 0.1);
        const height = s*u[2] - t*v[2] - w[2];
        // The projected (2, 3) curve has the same positive sign at all three crossings.
        assert(Math.abs(height) > 0.5 && height*d > 0);
        crossings.push([i, height > 0], [j, height < 0]);
    }
}
crossings.sort(([a], [b]) => a - b);
assert.equal(crossings.length, 6);
assert(crossings.every(([, over], i) => over !== crossings[(i + 1) % 6][1]));
console.log('Three alternating crossings of the same sign');

// Follow the chain by its labels rather than comparing rounded positions.
// At each joint interchange the two labels along the alternating suffix.
function endpoint(word, contact){
    let [x, y, z] = contacts[contact];
    for(let i = word.length - 2; i >= 0; i--){
        const [a, b, c, r] = balls[word[i]];
        const k = r*r/((x - a)**2 + (y - b)**2 + (z - c)**2);
        x = a + (x - a)*k;
        y = b + (y - b)*k;
        z = c + (z - c)*k;
    }
    return [x, y, z];
}

for(let depth = 0; depth <= 3; depth++){
    const word = Array.from({length: depth + 1}, (_, i) => i % 2);
    const seen = new Set();
    const total = N*(N - 1)**depth;
    let maxGap = 0;
    for(let step = 0; step < total; step++){
        const key = word.reduce((x, j) => x*N + j, 0);
        assert(!seen.has(key));
        seen.add(key);
        const j = word[depth];
        const k = (j + 1) % N;
        const before = endpoint(word, j);
        for(let i = depth; i >= 0 && (word[i] === j || word[i] === k); i--){
            word[i] = word[i] === j ? k : j;
        }
        const after = endpoint(word, j);
        maxGap = Math.max(maxGap, dist(before, after));
    }
    assert(word.every((j, i) => j === i % 2));
    assert(maxGap < 1e-11);
    console.log('Generation', depth, 'one cycle of', total, 'chords, max endpoint gap', maxGap);
}
