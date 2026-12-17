import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 10, elevation: 0, azimuth: 0,
    }),
    aspect: 1.95,
    uiParams: {
        fov: 34, focusDistance: 10, aperture: 0.01, exposure: 1, maxBounces: 6,
    },
};
