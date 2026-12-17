import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.26, 0.555, 0], distance: 1.597}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 50,
        focusDistance: 0.865,
        aperture: 0.016,
        exposure: 1,
        maxBounces: 12,
    },
};
