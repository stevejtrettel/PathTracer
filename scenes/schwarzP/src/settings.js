import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [-0.043, 0.413, 0.11],
        distance: 4,
        elevation: -11,
        azimuth: 20,
    }),
    aspect: 1.42,
    uiParams: {
        fov: 108, focusDistance: 4, aperture: 0, exposure: 1, maxBounces: 6,
    },
};
