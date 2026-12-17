import {complexSheets} from '../../shared/covers/complexSheets.js';

// w² = z⁵ − 1. Five finite branch points and one at infinity.
export default complexSheets({
    order: 2, power: 5, height: 0.52, spacing: 0.41, inlay: 0.012,
    rotate: {axis: [0.89112, -0.36911, 0.26395], angle: 62.0},
    tint: [0.67, 0.09, 0.38], center: [2.9, -1.6],
});
