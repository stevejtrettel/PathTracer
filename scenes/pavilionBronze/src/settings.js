import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -1.079278, 2.56334], distance: 4.4, elevation: 41, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 69, aperture: 0.006, focusDistance: 4.4, exposure: 1, maxBounces: 5},
};
