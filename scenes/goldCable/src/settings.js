import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.05, -0.012, 0], distance: 4, roll: 12}),
    aspect: 1.5,
    uiParams: {
        cameraVisibleLights: false,
        fov: 21,
        focusDistance: 3.67,
        aperture: 0.033,
        exposure: 1,
        maxBounces: 6,
    },
};
