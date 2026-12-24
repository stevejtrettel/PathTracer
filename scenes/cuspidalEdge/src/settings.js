import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.35, 0.18, 0], distance: 6}),
    aspect: 1.12,
    uiParams: {
        cameraVisibleLights: false,
        fov: 30,
        focusDistance: 6,
        aperture: 0,
        exposure: 1,
        maxBounces: 6,
    },
};
