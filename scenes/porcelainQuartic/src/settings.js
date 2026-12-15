import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 8, elevation: 22}),
    aspect: 1.12,
    uiParams: {fov: 32, focalLength: 8, exposure: 1, maxBounces: 6, aimLights: true},
};
