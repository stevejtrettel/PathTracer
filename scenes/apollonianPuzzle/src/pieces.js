import {reflectCircle} from '../../shared/packings/descartes.js';

// Reflect one slot of the Descartes quadruple at a time. The seed stores
// (bend*center, bend) in units where the enclosing radius is one.
export function missingPieces(seed, depth){
    const pieces = [];
    function visit(row, last, remaining){
        if(!remaining) return;
        for(let i = 0; i < 4; i++){
            // Two identical reflections cancel.
            if(i === last) continue;
            const next = reflectCircle(row, i);
            const [x, y, , k] = next;
            pieces.push({home: [x/k, y/k], radius: 1/k});
            const child = row.slice();
            child[i] = next;
            visit(child, i, remaining - 1);
        }
    }
    visit(seed, -1, depth);
    return pieces.sort((a, b) => b.radius - a.radius);
}

// Place the largest pieces first, in loose groups on either side of the
// diagonal between the trays. Reserve the uncut radii so the gap can change.
export function scatter(pieces, trays){
    // A fixed seed keeps the pieces in place when the scene reloads.
    let seed = 173;
    function random(){
        seed = (1664525*seed + 1013904223) >>> 0;
        return seed / 2 ** 32;
    }
    const occupied = trays.map(([x, y]) => ({x, y, radius: 1.055}));
    const groups = [[-0.65, -1.0], [0.20, 0.96], [-1.6, -1.06], [-0.20, -0.64], [1.15, 1.13]];
    return pieces.map(({home, radius}, i) => {
        const [cx, cy] = groups[i % groups.length];
        for(let attempt = 0; attempt < 1000; attempt++){
            const x = cx + (random() + random() - 1)*0.86;
            const y = cy + (random() + random() - 1)*0.58;
            if(Math.abs(x) + radius > 2.19 || Math.abs(y) + radius > 1.48) continue;
            const overlaps = occupied.some(p =>
                Math.hypot(x - p.x, y - p.y) < radius + p.radius + 0.014
            );
            if (overlaps) continue;
            occupied.push({x, y, radius});
            return {x, y, radius, home};
        }
        throw new Error('No room for loose tile ' + i);
    });
}
