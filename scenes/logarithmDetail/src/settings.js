import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.9, 0.05, 0.26], distance: 3.7}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 25,
        focusDistance: 3.04,
        aperture: 0.039,
        exposure: 1,
        maxBounces: 18,
    },
};
