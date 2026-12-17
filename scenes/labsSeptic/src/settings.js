import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 8, elevation: 23, azimuth: 0,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 40, focusDistance: 7.8, aperture: 0.04, exposure: 1, maxBounces: 6,
    },
};
