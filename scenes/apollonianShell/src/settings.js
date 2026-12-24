import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, -0.55, 0.835],
        distance: 0.358,
        azimuth: -28,
        elevation: -52,
    }),
    aspect: 1.25,
    uiParams: {fov: 58, focusDistance: 0.358, aperture: 0.00095, exposure: 1, maxBounces: 5},
};
