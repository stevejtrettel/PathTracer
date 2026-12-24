import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [-0.15, 0.56, 0.1],
        distance: 7.6,
        azimuth: 33,
        elevation: 13,
    }),
    aspect: 4/3,
    uiParams: {
        cameraVisibleLights: false,
        fov: 34,
        aperture: 0.004,
        focusDistance: 7,
        exposure: 1,
        maxBounces: 8,
    },
    values: {kleinR: 1.8, kleinI: 1.8, detail: 32},
};
