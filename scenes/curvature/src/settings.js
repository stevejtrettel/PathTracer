import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.21, 0, 0], distance: 6, azimuth: 28, elevation: 40, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 36, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
