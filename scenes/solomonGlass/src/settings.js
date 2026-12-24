import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.09, 0, 0], distance: 8.9, elevation: 1, azimuth: 10}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 36,
        focusDistance: 8.1,
        aperture: 0.145,
        exposure: 1,
        maxBounces: 16,
    },
};
