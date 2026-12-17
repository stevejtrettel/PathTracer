import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 7, elevation: 19, azimuth: 12,
    }),
    aspect: 1.23,
    uiParams: {
        fov: 35, focusDistance: 6.2, aperture: 0.025, exposure: 1, maxBounces: 6,
    },
};
