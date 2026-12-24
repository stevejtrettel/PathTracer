import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 5}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 28,
        focusDistance: 5,
        aperture: 0,
        exposure: 0.75,
        maxBounces: 6,
    },
};
