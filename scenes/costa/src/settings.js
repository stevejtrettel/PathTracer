import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.09, 0], distance: 5.45, elevation: 12}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 54,
        focusDistance: 4.9,
        aperture: 0.009,
        exposure: 1,
        maxBounces: 7,
    },
};
