import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, 0], distance: 9, elevation: 21, azimuth: 0,
    }),
    aspect: 1.9,
    uiParams: {
        fov: 38, focusDistance: 9, aperture: 0.01, exposure: 1, maxBounces: 6,
    },
};
