import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.12, 0], distance: 9.7, elevation: 9, azimuth: 22}),
    aspect: 1.4,
    uiParams: {fov: 64, focusDistance: 9.7, aperture: 0, exposure: 1, maxBounces: 3},
};
