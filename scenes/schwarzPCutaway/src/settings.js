import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 1.1, 0], distance: 8.6, elevation: 26, azimuth: -45,
    }),
    aspect: 1.24,
    uiParams: {
        fov: 34, focusDistance: 8.6, aperture: 0, exposure: 1, maxBounces: 6,
    },
};
