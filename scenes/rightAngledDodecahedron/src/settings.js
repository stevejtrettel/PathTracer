import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0.435, 0], distance: 3.35, elevation: 21, azimuth: 3,
    }),
    aspect: 1.4,
    uiParams: {fov: 32, aperture: 0.023, focusDistance: 3.03, exposure: 1, maxBounces: 8},
};
