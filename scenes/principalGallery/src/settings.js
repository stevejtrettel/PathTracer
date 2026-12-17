import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.26, 0], distance: 18, elevation: 16}),
    aspect: 2.35,
    uiParams: {fov: 35, focusDistance: 18, exposure: 1, maxBounces: 5, aimLights: true},
};
