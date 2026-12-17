import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0.015, 0.064, 0], distance: 4.41, azimuth: 8, elevation: 44,
    }),
    aspect: 1.4,
    uiParams: {fov: 34, aperture: 0.023, focusDistance: 4.41, exposure: 1, maxBounces: 7},
};
