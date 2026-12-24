import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.0, 0], distance: 6, elevation: 18, azimuth: 34}),
    aspect: 1.25,
    uiParams: {fov: 32, focusDistance: 5.75, aperture: 0.018, exposure: 1, maxBounces: 9},
};
