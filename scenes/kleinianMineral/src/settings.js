import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.24, 0.28, -0.18], distance: 3.15, azimuth: 49, elevation: 9}),
    aspect: 4/3,
    uiParams: {
        cameraVisibleLights: false,
        fov: 34,
        aperture: 0.018,
        focusDistance: 2.36,
        exposure: 1,
        maxBounces: 8,
    },
    values: {kleinR: 1.8, kleinI: 1.8, detail: 22},
};
