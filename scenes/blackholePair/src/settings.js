import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 8, elevation: 28}),
    aspect: 1.8,
    uiParams: {fov: 39, focusDistance: 7.8, aperture: 0.019, exposure: 1, maxBounces: 9},
};
