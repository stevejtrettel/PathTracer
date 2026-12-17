import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 8, elevation: 15, azimuth: 24,
    }),
    aspect: 1.58,
    uiParams: {
        fov: 36, focusDistance: 7.7, aperture: 0.018, exposure: 1, maxBounces: 6,
    },
};
