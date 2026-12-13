import {lib, glsl, take, fail} from '../scenegen/index.js';

// A Descartes reflection changes one circle but preserves the packing.
// Replace the largest bend while this makes it smaller. Sorting makes
// the framing independent of the order in which the bends were given.
function rootBends(bends){
    if(!Array.isArray(bends) || bends.length !== 4 || ![...bends].every(Number.isFinite)){
        fail('apollonianPacking(): supply four finite signed curvatures');
    }
    const scale = Math.max(...bends.map(Math.abs));
    if(!scale) fail('apollonianPacking(): the bends cannot all be zero');
    // A power of two preserves exact integer relations during reduction.
    const unit = 2 ** Math.min(1023,Math.floor(Math.log2(scale)));
    const root = bends.map(x => x/unit);
    const sum = root.reduce((s,x) => s+x,0);
    const squares = root.reduce((s,x) => s+x*x,0);
    if(sum <= 0 || Math.abs(sum*sum - 2*squares) > 1e-10){
        fail('apollonianPacking(): expected a Descartes quadruple with positive sum and (sum b)² = 2 sum(b²)');
    }

    for(let i=0; i<4096; i++){
        const [a,b,c,d] = root.sort((x,y) => x-y);
        if(d <= a+b+c + 1e-12) return root.map(x => x*unit);
        root[3] = 2*(a+b+c)-d;
    }
    fail('apollonianPacking(): reduction lost precision, try smaller root bends');
}

// The shader stores (bend * centre, bend). The outer circle is the
// unit circle, and the largest inner circle sits on the positive x axis.
export function descartesSeed(bends){
    return seedFromRoot(rootBends(bends));
}

function seedFromRoot([outer,...inner]){
    if(Math.abs(outer) < 1e-10*inner[2]){
        // Two parallel lines y = ±1 and two unit circles between them.
        return [[0,1,0,0], [0,-1,0,0], [-1,0,0,1], [1,0,0,1]];
    }
    const [b,c,d] = inner.map(k => k / -outer);
    const x = b-1;

    // The centre scaled by k has length k-1. Tangency to the first
    // circle fixes its x coordinate. Descartes gives the two heights
    // directly, even when the first two circles lie on a diameter.
    const height = (b+c-1-d)/x;
    const y = c === d ? 1 : Math.abs(height) < 1e-12 ? 0 : height;
    return [
        [0, 0, 0, -1],
        [x, 0, 0, b],
        [c-1-2/x, y,   0, c],
        [d-1-2/x, y-2, 0, d],
    ];
}

export function apollonianPacking(bends, options){
    const {steps,pearls,geometry,depth,extent} = take('apollonianPacking()',options,{
        steps: 26, pearls: false, geometry: null, depth: 0.018, extent: 4,
    });
    const root = rootBends(bends);
    const [a,b,c,d] = seedFromRoot(root);
    // Undo the normalization only for the curvature read by the artist.
    const bendScale = a[3] === 0 ? root[2] : -root[0];
    if(typeof pearls !== 'boolean' && !(pearls?.__knob && pearls.type === 'bool')){
        fail('apollonianPacking(): pearls must be true or false');
    }
    if(!(steps?.__knob && steps.type === 'int' && steps.min >= 0 && steps.max <= 60)
        && !(Number.isInteger(steps) && steps >= 0 && steps <= 60)){
        fail('apollonianPacking(): steps must be an integer from 0 to 60');
    }
    const seed = glsl`mat4(${a}, ${b}, ${c}, ${d})`;
    if(geometry !== null){
        if(typeof geometry !== 'function' || pearls !== false){
            fail('apollonianPacking(): supply a geometry function or use pearls');
        }
        return geometry({seed, steps, bendScale});
    }
    for(const size of [depth,extent]){
        const min = size?.__knob && size.type === 'float' ? size.min : size;
        if(!Number.isFinite(min) || min <= 0) fail('apollonianPacking(): depth and extent must be positive');
    }
    const lift = pearls?.__knob ? glsl`int(${pearls})` : Number(pearls);
    return lib.descartes({seed, steps, bendScale, pearls: lift, depth, extent});
}
