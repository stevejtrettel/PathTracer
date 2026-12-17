import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.11, 0], distance: 4.2, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 38,
        focusDistance: 4.3,
        aperture: 0.002,
        exposure: 1,
        maxBounces: 16,
    },
    values: {depth: 0},
};
