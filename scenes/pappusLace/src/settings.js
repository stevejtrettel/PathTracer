import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.496, 0.772, 0], distance: 1.907}),
    aspect: 1.25,
    uiParams: {
        cameraVisibleLights: false,
        fov: 24,
        focusDistance: 1.635,
        aperture: 0.003,
        exposure: 1,
        maxBounces: 12,
    },
};
