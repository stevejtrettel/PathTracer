import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, -0.34], distance: 6, azimuth: 10, elevation: 33, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 39, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 6, aimLights: true},
};
