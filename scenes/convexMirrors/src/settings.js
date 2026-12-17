import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0.03, 0.16, 0.042], distance: 3.83, azimuth: 10, elevation: 44,
    }),
    aspect: 1.4,
    uiParams: {fov: 35, aperture: 0.024, focusDistance: 3.83, exposure: 1, maxBounces: 6},
};
