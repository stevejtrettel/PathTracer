import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 10.6, azimuth: 13, elevation: 21}),
    aspect: 1.25,
    uiParams: {fov: 45, aperture: 0.015, focusDistance: 7.22, exposure: 1, maxBounces: 5},
};
