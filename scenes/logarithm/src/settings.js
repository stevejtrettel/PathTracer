import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 7.85, azimuth: -3}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 36,
        focusDistance: 7.6,
        aperture: 0.056,
        exposure: 1,
        maxBounces: 18,
    },
};
