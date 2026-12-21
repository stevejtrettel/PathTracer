import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.3, 0], distance: 9.5, azimuth: 10, elevation: 25}),
    aspect: 0.8,
    uiParams: {fov: 26, focusDistance: 9.5, aperture: 0.05, exposure: 1, maxBounces: 20},
};
