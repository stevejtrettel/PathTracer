import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [1.376382, -2.060922, 1.52394], distance: 3, elevation: 20, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 69, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 5},
};
