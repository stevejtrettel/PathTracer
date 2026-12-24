import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.35, 0], distance: 16, elevation: 6}),
    aspect: 16 / 9,
    values: {linkRadius: 1.01, bandWidth: 0.022, studioRim: 5, studioFill: 1.5},
    uiParams: {
        cameraVisibleLights: false,
        fov: 27,
        focusDistance: 16,
        aperture: 0,
        exposure: 1,
        maxBounces: 10,
    },
};
