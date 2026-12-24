import {orbitView} from '../../../js/Camera.js';

// The ideal boundary is the plane z = 0.
export default {
    camera: orbitView({position: [0, 0, 0.423], elevation: 25.5, up: 'z'}),
    aspect: 1.6,
    uiParams: {fov: 72, aperture: 0.002, focusDistance: 0.57, exposure: 1, maxBounces: 8},
};
