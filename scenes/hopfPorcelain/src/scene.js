import {ceramicFibers} from '../../shared/hopf/ceramicFibers.js';

// Equal steps in latitude give equal arc lengths on a loxodrome.
// Longitude is linear in Mercator height, so the bearing is constant.
const low = -25 * Math.PI / 180;
const high = 78 * Math.PI / 180;
const mercator = phi => Math.asinh(Math.tan(phi));
const turns = 2.24;
const count = 16;
const points = Array.from({length: count}, (_, i) => {
    const phi = low + (high - low) * i / (count - 1);
    const t = (mercator(phi) - mercator(low)) / (mercator(high) - mercator(low));
    const angle = 2.8 + 2 * Math.PI * turns * t;
    const r = Math.cos(phi);
    return [r * Math.cos(angle), Math.sin(phi), r * Math.sin(angle)];
});

export default ceramicFibers({
    points, thickness: 0.061, tilt: 73,
    palette: [
        [1.72, 1.19, 1.14],
        [0.028, 0.083, 0.29],
        [0.39, 0.86, 0.83],
        [0.044, 0.18, 0.4],
    ],
    studio: {color: [0.032, 0.035, 0.046], key: 8, rim: 15, fill: 2},
});
