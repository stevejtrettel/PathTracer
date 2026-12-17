import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0.32], distance: 11, elevation: -19}),
    aspect: 1.47,
    uiParams: {fov: 25.7, aperture: 0, focusDistance: 11, exposure: 1, maxBounces: 5},
};
