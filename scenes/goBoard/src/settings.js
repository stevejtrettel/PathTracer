import {orbitView} from '../../../js/Camera.js';

// Low across the corner, focused on the stones under the star point.
export default {
    camera: orbitView({
        target: [-1.25, 0.4, -0.5],
        distance: 10.5,
        azimuth: 2,
        elevation: 21,
    }),
    aspect: 1.5,
    uiParams: {fov: 32, focusDistance: 10.3, aperture: 0.1, exposure: 1, maxBounces: 12},
};
