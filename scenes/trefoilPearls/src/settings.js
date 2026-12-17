import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.11, 0], distance: 4.06, azimuth: -5, elevation: 3}),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 4, aperture: 0.002, exposure: 1, maxBounces: 6},
    values: {depth: 2, cutoff: 0},
};
