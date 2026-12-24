import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.35, 0], distance: 7.4, elevation: 29}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 32, focusDistance: 7.4, aperture: 0, exposure: 1, maxBounces: 6},
};
