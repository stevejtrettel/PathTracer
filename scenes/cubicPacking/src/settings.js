import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 1.8, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 44, aperture: 0.002, focusDistance: 1.49, exposure: 1, maxBounces: 5},
};
