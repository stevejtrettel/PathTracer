import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 17.5, azimuth: 28, elevation: 23}),
    aspect: 1.25,
    uiParams: {fov: 31, aperture: 0.003, focusDistance: 8.7, exposure: 1, maxBounces: 5},
};
