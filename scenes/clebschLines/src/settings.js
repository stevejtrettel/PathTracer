import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, -0.12, 0], distance: 6.8, elevation: 9, azimuth: -3,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 32, focusDistance: 6.46, aperture: 0.045, exposure: 1, maxBounces: 6,
    },
};
