import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, -0.24, 0], distance: 13, elevation: 11, azimuth: 9,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 40, focusDistance: 12.6, aperture: 0.06, exposure: 1, maxBounces: 6,
    },
};
