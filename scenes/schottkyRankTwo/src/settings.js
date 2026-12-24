import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 3.65, azimuth: -7, elevation: 15}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 44,
        focusDistance: 3.65,
        aperture: 0.003,
        exposure: 1,
        maxBounces: 10,
    },
};
