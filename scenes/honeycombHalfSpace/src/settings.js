import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({position: [1.376382, -4.88, 2.55], elevation: 20, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 69, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 5},
};
