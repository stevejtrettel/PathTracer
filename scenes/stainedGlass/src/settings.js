import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.065, -0.02, 0], distance: 3.67, azimuth: 13, elevation: -6}),
    aspect: 1,
    uiParams: {fov: 36, aperture: 0, focusDistance: 3.67, exposure: 1, maxBounces: 7},
};
