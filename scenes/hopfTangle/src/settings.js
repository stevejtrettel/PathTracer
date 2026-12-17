import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.13, 0.01, 0], distance: 5.2, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 36, focusDistance: 4.6, aperture: 0.118, exposure: 1, maxBounces: 7},
};
