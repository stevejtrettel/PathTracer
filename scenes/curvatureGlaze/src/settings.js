import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0.08, 0],
        distance: 8.25,
        azimuth: 12,
        elevation: 10,
        roll: -27,
    }),
    aspect: 1.4,
    uiParams: {
        cameraVisibleLights: false,
        fov: 32,
        focusDistance: 8.25,
        aperture: 0,
        exposure: 1,
        maxBounces: 6,
    },
};
