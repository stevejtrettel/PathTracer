import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.32, 0.19, 0.15], distance: 3.65, azimuth: -48, elevation: 28}),
    aspect: 4/3,
    uiParams: {
        cameraVisibleLights: false,
        fov: 34,
        aperture: 0.016,
        focusDistance: 3.47,
        exposure: 1,
        maxBounces: 8,
    },
    values: {kleinR: 1.8, kleinI: 1.8, detail: 22},
};
