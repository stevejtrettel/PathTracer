import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.29, 0.04, 0], distance: 10.6, elevation: 14, azimuth: 5}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 32,
        focusDistance: 10.5,
        aperture: 0.008,
        exposure: 1,
        maxBounces: 18,
    },
};
