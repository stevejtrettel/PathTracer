import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({position: [0, -0.63, 1.16], elevation: 42, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 92, aperture: 0.003, focusDistance: 1.17, exposure: 1.32, maxBounces: 5},
};
