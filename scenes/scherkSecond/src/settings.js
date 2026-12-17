import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 9, elevation: 5, azimuth: 0,
    }),
    aspect: 1.05,
    uiParams: {
        fov: 27, focusDistance: 9, aperture: 0.01, exposure: 1, maxBounces: 6,
    },
};
