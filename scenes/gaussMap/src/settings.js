import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.46, 0], distance: 10.8, elevation: 10}),
    aspect: 1.78,
    uiParams: {
        cameraVisibleLights: false,
        fov: 32,
        focusDistance: 10.8,
        aperture: 0,
        exposure: 1,
        maxBounces: 6,
    },
};
