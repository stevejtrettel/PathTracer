import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 1.53, 0], distance: 9, elevation: 14, azimuth: 29,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 34, focusDistance: 8.53, aperture: 0.055, exposure: 1, maxBounces: 6,
    },
};
