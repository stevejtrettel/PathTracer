import {orbitView} from '../../../js/Camera.js';

// From across the bar, with both lamps and all three bottles in view.
export default {
    camera: orbitView({target: [4.4, 4.2, -5], distance: 19, azimuth: 1, elevation: 4}),
    aspect: 1.5,
    uiParams: {fov: 53, focusDistance: 18, aperture: 0.1, exposure: 1, maxBounces: 12},
};
