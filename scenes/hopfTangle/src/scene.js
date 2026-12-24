import {ceramicFibers} from '../../shared/hopf/ceramicFibers.js';

// Sample a spherical cap at equal height intervals with the golden angle.
const count = 15;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const points = Array.from({length: count}, (_, i) => {
    const y = 1 - (i + 0.5) * 1.24 / count;
    const r = Math.sqrt(1 - y * y);
    const a = i * goldenAngle;
    return [r * Math.cos(a), y, r * Math.sin(a)];
});

export default ceramicFibers({
    points, thickness: 0.082, tilt: 67,
    palette: [
        [1.48, 1.1, 0.96],
        [0.018, 0.147, 0.18],
        [0.12, 0.52, 0.51],
        [0.98, 0.106, 0.041],
    ],
    studio: {color: [0.022, 0.016, 0.024], key: 8, rim: 14, fill: 2},
});
