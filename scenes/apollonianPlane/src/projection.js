import {reflectCircle, tetrahedralCaps as caps} from '../../shared/packings/descartes.js';

// Send a point of the residual set to infinity. Repeating this word
// zooms into a gap that never ends at a tangency.
const word = [0, 1, 0, 1, 0, 1, 2, 3];
const gap = caps.slice();
for(let repeat = 0; repeat < 6; repeat++){
    for(const slot of word) gap[slot] = reflectCircle(gap, slot);
}

function unit(v){
    const length = Math.hypot(...v);
    return v.map(x => x/length);
}

function dot([x, y, z], [a, b, c]){
    return x*a + y*b + z*c;
}

const pole = unit(gap[3].slice(0, 3));
const [x, y, z] = pole;
const east = unit([-y, x, 0]);
// The cross product of pole and east, before normalization.
const north = unit([-x*z, -y*z, x*x + y*y]);

// Substitute u = (2x east + 2y north + (r²-1)pole)/(1+r²) into v·u = 1.
// The result is an ordinary planar seed (bend × center, bend).
export const planeSeed = caps.map(v => [
    dot(east, v)/Math.SQRT2,
    dot(north, v)/Math.SQRT2,
    0,
    (1 - dot(pole, v))/Math.SQRT2,
]);
