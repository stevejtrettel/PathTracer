import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.035, 0], distance: 4.95}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 32,
        focusDistance: 4.48,
        aperture: 0.014,
        exposure: 1,
        maxBounces: 12,
    },
};
