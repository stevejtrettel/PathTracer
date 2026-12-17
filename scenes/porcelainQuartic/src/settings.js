import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 1.06, 0], distance: 8, elevation: 23, azimuth: -4,
    }),
    aspect: 1.4,
    uiParams: {
        fov: 38, focusDistance: 7.32, aperture: 0.053, exposure: 1, maxBounces: 6,
    },
};
