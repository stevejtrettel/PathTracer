import {trace, glsl, material} from '../../../js/scenegen/index.js';
import {grid, checker} from '../../../js/presets/index.js';

// Reference lines for the lensing and thin-sheet scenes. The walls sit beyond
// the radius-40 optical medium and inside the tracer's far limit.

// Longitude and latitude, scaled to one line every five degrees.
const angles = glsl`vec2(atan(q.x, -q.z), atan(q.y, length(q.xz))) * (36.0/PI)`;

// The chart only emits, so a ray ends when it reaches the wall.
const ink = emit => material({emit, diffuse: [0, 0, 0]});

export const opticalGrid = trace.room('graticule', {
    halfSize: [52, 52, 52],
    material: ink([0.012, 0.033, 0.075])
        .where(checker(angles), ink([0.036, 0.098, 0.16]))
        .where(grid(angles, {width: 0.014}), ink([0.38, 0.66, 0.91]))
        .where(glsl`abs(q.y) < 0.19`, ink([1.9, 0.62, 0.12])),
});
