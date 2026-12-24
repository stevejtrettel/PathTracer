import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 9.95, azimuth: 14, elevation: 25}),
    aspect: 1.35,
    uiParams: {
        cameraVisibleLights: false,
        fov: 32,
        focusDistance: 9.95,
        aperture: 0,
        exposure: 1,
        maxBounces: 6,
    },
};
