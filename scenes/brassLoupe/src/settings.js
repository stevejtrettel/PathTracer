import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.59, 0], distance: 9, azimuth: 26, elevation: 61}),
    aspect: 1.5,
    uiParams: {fov: 25, focusDistance: 9.5, aperture: 0.026, exposure: 1, maxBounces: 16},
};
