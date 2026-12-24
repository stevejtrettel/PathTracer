import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 8.3}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 36,
        focusDistance: 8.3,
        aperture: 0.065,
        exposure: 1,
        maxBounces: 14,
    },
};
