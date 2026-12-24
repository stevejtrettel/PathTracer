import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0, -2],
        distance: 29,
        azimuth: 18,
        elevation: 21,
        roll: -21,
    }),
    aspect: 1.5,
    uiParams: {
        cameraVisibleLights: false,
        fov: 32,
        focusDistance: 29,
        aperture: 0,
        exposure: 1,
        maxBounces: 6,
    },
};
