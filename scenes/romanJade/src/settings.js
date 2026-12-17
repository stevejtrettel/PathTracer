import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0.88, 0], distance: 5.7, elevation: 11, azimuth: -4,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 31, focusDistance: 5.48, aperture: 0.046, exposure: 1, maxBounces: 10,
    },
};
