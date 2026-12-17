import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.617, -0.761, 0], distance: 1.76, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 38,
        focusDistance: 1.76,
        aperture: 0.00025,
        exposure: 1,
        maxBounces: 16,
    },
    values: {depth: 0, fraction: 0.105},
};
