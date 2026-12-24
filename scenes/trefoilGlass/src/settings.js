import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.15, 0.28, 0], distance: 9.65, elevation: 10, azimuth: -5}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 36,
        focusDistance: 9.32,
        aperture: 0.152,
        exposure: 1,
        maxBounces: 16,
    },
};
