import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [1.07, 0.66, 0.6], distance: 1.96, azimuth: 14, elevation: 2}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 42,
        focusDistance: 1.92,
        aperture: 0.05,
        exposure: 1,
        maxBounces: 7,
    },
};
