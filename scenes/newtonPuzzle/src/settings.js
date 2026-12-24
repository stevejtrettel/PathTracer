import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0.21], distance: 8, azimuth: 0, elevation: 0, up: 'z'}),
    aspect: 1.1,
    uiParams: {fov: 33, focusDistance: 8, aperture: 0, exposure: 1, maxBounces: 5, aimLights: true},
};
