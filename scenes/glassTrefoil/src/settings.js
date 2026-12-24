import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.28, 0], distance: 5.22}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 38,
        focusDistance: 5.22,
        aperture: 0.002,
        exposure: 1,
        maxBounces: 16,
    },
};
