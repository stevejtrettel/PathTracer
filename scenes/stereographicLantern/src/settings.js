import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [1.18, -1.13, -1.25], distance: 14.5, elevation: 51, up: 'z'}),
    aspect: 1.5,
    uiParams: {fov: 35, focusDistance: 14.5, aperture: 0, exposure: 1, maxBounces: 5, aimLights: true},
};
