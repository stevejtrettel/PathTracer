import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, -0.21, 0], distance: 9.6, elevation: 29, azimuth: 13,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 39, focusDistance: 9.2, aperture: 0.055, exposure: 1, maxBounces: 6,
    },
};
