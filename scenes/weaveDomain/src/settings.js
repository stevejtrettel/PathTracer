import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0.395, 0, 0], distance: 10.45, azimuth: 0, elevation: 0,
    }),
    aspect: 1.4,
    uiParams: {fov: 18, aperture: 0.008, focusDistance: 10.45, exposure: 1, maxBounces: 10},
};
