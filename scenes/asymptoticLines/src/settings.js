import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.35, 0], distance: 8.1, elevation: 14}),
    aspect: 1.05,
    uiParams: {
        cameraVisibleLights: false,
        fov: 32,
        focusDistance: 8.1,
        aperture: 0,
        exposure: 1,
        maxBounces: 6,
    },
};
