import {orbitView} from '../../../js/Camera.js';

// Close and low, focused on the nearer die.
export default {
    camera: orbitView({target: [0.1, 0.4, -0.3], distance: 8.6, azimuth: -6, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 30, focusDistance: 7.9, aperture: 0.07, exposure: 1, maxBounces: 24},
};
