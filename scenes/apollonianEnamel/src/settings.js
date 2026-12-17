import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.091, 0], distance: 4.5, elevation: -34}),
    aspect: 1.17,
    uiParams: {fov: 32, aperture: 0, focusDistance: 4.5, exposure: 0.91, maxBounces: 5},
};
