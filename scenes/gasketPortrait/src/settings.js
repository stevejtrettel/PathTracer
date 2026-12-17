import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.035, 0.055, 0], distance: 2.82, azimuth: 23, elevation: 9}),
    aspect: 1.25,
    uiParams: {fov: 37, aperture: 0.013, focusDistance: 1.98, exposure: 1, maxBounces: 5},
};
