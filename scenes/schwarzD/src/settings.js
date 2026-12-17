import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 1.15, 0], distance: 8.6, elevation: 24, azimuth: 0,
    }),
    aspect: 1.22,
    uiParams: {
        fov: 35, focusDistance: 8, aperture: 0.035, exposure: 1, maxBounces: 6,
    },
};
