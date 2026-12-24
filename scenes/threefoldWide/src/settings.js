import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.13, 0], distance: 9.25}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 36,
        focusDistance: 8.85,
        aperture: 0.065,
        exposure: 1,
        maxBounces: 14,
    },
};
