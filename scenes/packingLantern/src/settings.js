import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.04, 0], distance: 6.35, azimuth: 11, elevation: 17}),
    aspect: 1.5,
    uiParams: {
        cameraVisibleLights: false,
        fov: 39,
        focusDistance: 6.35,
        aperture: 0,
        exposure: 1,
        maxBounces: 6,
    },
};
