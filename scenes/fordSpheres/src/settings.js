import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0.175, 0.33, 0], distance: 6.7, azimuth: 23, elevation: 3,
    }),
    aspect: 1.8,
    uiParams: {fov: 33, aperture: 0.012, focusDistance: 6.7, exposure: 1, maxBounces: 8},
};
