import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.9, 0], distance: 14, azimuth: -12, elevation: 22}),
    aspect: 1.5,
    uiParams: {fov: 32, focusDistance: 13.7, aperture: 0.06, exposure: 1, maxBounces: 16},
};
