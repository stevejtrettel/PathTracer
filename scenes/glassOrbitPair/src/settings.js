import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4.7, azimuth: 0, elevation: 9}),
    aspect: 1.32,
    uiParams: {
        fov: 38,
        aperture: 0,
        focusDistance: 4.7,
        exposure: 1,
        maxBounces: 13,
        cameraVisibleLights: false,
    },
};
