import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 3.55, azimuth: 0, elevation: 0}),
    aspect: 1.5,
    uiParams: {
        fov: 34,
        aperture: 0,
        focusDistance: 3.55,
        exposure: 1,
        maxBounces: 9,
        cameraVisibleLights: false,
    },
};
