import {complexSheets} from '../../shared/covers/complexSheets.js';

// The three cube roots of z differ by rotations of 120°. Plot their real parts.
export default complexSheets({
    order: 3, height: 1.05, spacing: 0.24, radial: true,
    rotate: {axis: [0.92978, 0.15559, -0.33363], angle: 26.546},
    tint: [0.064, 0.3, 0.82], center: [2.5, -1.8],
});
