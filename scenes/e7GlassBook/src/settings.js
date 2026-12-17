import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.29, 0.04, 0], distance: 10.6, elevation: 7, azimuth: -2}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 36,
        focusDistance: 10.5,
        aperture: 0.008,
        exposure: 1,
        maxBounces: 18,
    },
    values: {glassPage: 1, depth: 0.12, ior: 1.12, width: 0.016},
};
