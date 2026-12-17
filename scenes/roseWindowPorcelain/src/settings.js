import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -1.376382, 0], distance: 4.4}),
    aspect: 1.25,
    uiParams: {fov: 56, aperture: 0.002, focusDistance: 3.1, exposure: 1, maxBounces: 5},
};
