import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.2, 0.85, 0.1], distance: 13.5, azimuth: 9, elevation: 25}),
    aspect: 1.5,
    uiParams: {fov: 30, focusDistance: 13.3, aperture: 0.09, exposure: 1, maxBounces: 16},
};
