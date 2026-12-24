import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0.38, -0.03, 0.06],
        distance: 5.7,
        azimuth: -4,
        elevation: 3,
    }),
    aspect: 1.4,
    uiParams: {fov: 34, aperture: 0.009, focusDistance: 5.7, exposure: 1, maxBounces: 10},
};
