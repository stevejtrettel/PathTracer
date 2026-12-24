import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [1.16, 2.01, 1.34],
        distance: 11.35,
        elevation: 28,
        azimuth: -35,
    }),
    aspect: 1.5,
    uiParams: {fov: 47, aperture: 0, focusDistance: 11.35, exposure: 1, maxBounces: 4},
};
