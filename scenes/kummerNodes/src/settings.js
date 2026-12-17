import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 8.8, elevation: 11, azimuth: 6,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 36, focusDistance: 8.25, aperture: 0.055, exposure: 1, maxBounces: 6,
    },
};
