import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 3.9, azimuth: 0, elevation: 0}),
    aspect: 1.32,
    uiParams: {
        fov: 44,
        aperture: 0,
        focusDistance: 3.9,
        exposure: 1,
        maxBounces: 9,
        cameraVisibleLights: false,
    },
};
