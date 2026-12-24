import {complexSheets} from '../../shared/covers/complexSheets.js';

// For w² = z, a trip around the origin exchanges the two roots.
export default complexSheets({
    order: 2, height: 0.84, spacing: 0.265,
    rotate: {axis: [1, 0, 0], angle: 34},
    tint: [0.04, 0.64, 0.69], center: [2.5, -1.8],
});
