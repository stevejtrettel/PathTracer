import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.85, 0], distance: 5, azimuth: 52, elevation: 11}),
    aspect: 1.5,
    uiParams: {fov: 47, aperture: 0, focusDistance: 5, exposure: 1, maxBounces: 7},
};
