import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 11, azimuth: 23, elevation: 9}),
    aspect: 1.25,
    uiParams: {fov: 37, aperture: 0.003, focusDistance: 8.7, exposure: 1, maxBounces: 5},
};
