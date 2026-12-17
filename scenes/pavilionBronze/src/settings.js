import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({position: [0, -4.4, 5.45], elevation: 41, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 69, aperture: 0.006, focusDistance: 4.4, exposure: 1, maxBounces: 5},
};
