import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.19, 0.09, 0], distance: 5.4, elevation: -5, azimuth: -6}),
    aspect: 1.5,
    // Focus on the near strand at the crossing, just in front of the page.
    uiParams: {fov: 35, focusDistance: 4.95, aperture: 0.106, exposure: 1, maxBounces: 16},
};
