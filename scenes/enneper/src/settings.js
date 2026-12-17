import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 8, elevation: 0, azimuth: 0,
    }),
    aspect: 1.32,
    uiParams: {
        fov: 41, focusDistance: 8, aperture: 0.01, exposure: 1, maxBounces: 6,
    },
};
