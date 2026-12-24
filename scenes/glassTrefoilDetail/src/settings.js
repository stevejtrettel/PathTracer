import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.76, 0.416, 0], distance: 2.18, roll: 53}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 38,
        focusDistance: 2.18,
        aperture: 0.00025,
        exposure: 1,
        maxBounces: 16,
    },
    values: {depth: 0, fraction: 0.105},
};
