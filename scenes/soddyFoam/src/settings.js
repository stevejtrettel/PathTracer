import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [-0.06, -0.015, 0],
        distance: 2.65,
        elevation: -10,
        azimuth: 10,
    }),
    aspect: 1,
    uiParams: {
        cameraVisibleLights: false,
        fov: 47,
        aperture: 0,
        focusDistance: 2.65,
        exposure: 1,
        maxBounces: 4,
    },
};
