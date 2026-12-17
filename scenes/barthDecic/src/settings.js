import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 7.8, elevation: 10, azimuth: 5,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 39, focusDistance: 7.25, aperture: 0.037, exposure: 1, maxBounces: 6,
    },
};
