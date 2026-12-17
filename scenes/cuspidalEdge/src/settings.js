import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.4, 0, 0], distance: 6, azimuth: -85, elevation: 44, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 28, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
