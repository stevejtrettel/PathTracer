import {complexSheets} from '../../shared/covers/complexSheets.js';

// The two sheets of w² = z³ − 1 branch at the three cube roots of unity.
export default complexSheets({
    order: 2, power: 3, height: 0.59, spacing: 0.46,
    rotate: {axis: [0.91449, -0.34191, 0.21634], angle: 62.644},
    tint: [0.76, 0.08, 0.21], center: [2.5, -1.8],
});
