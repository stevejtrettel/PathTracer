import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [-0.066, 0.951, 0],
        distance: 0.6,
        azimuth: -56,
        elevation: 4,
    }),
    aspect: 1.25,
    uiParams: {fov: 41, focusDistance: 0.6, aperture: 0.0008, exposure: 1, maxBounces: 8},
};
