import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.668133, -0.768363], distance: 3, elevation: 40, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 92, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 5},
};
