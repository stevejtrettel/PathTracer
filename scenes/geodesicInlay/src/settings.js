import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.19, -0.06, 0], distance: 5, azimuth: -44, elevation: 26, roll: 45}),
    aspect: 1.5,
    uiParams: {
        cameraVisibleLights: false,
        fov: 20,
        focusDistance: 4.99,
        aperture: 0.024,
        exposure: 1,
        maxBounces: 6,
    },
};
