import {complexSheets} from '../../complexSheets.js';

// w³ = z² − 1. Each of the two finite branch points cycles all three sheets.
export const portrait = {
    order: 3, power: 2, imaginary: true, height: 1.12, spacing: 0.44, inlay: 0.009,
    rotate: {axis: [1, 0, 0], angle: 9},
    tint: [0.075, 0.32, 0.8], center: [0.3, -0.3],
};

export default complexSheets(portrait);
