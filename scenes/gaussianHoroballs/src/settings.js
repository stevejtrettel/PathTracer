import {orbitView} from '../../../js/Camera.js';

// Horizontal coordinates x,y. The ideal boundary is z=0.
export default {
    camera: orbitView({target: [0, 0.514474, 0.177609], distance: 0.57, elevation: 25.5, up: 'z'}),
    aspect: 1.6,
    uiParams: {fov: 72, aperture: 0.002, focusDistance: 0.57, exposure: 1, maxBounces: 8},
};
