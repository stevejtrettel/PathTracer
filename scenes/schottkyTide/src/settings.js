import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.01, 0, 0], distance: 0.42, azimuth: -21, elevation: 28}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 44, focusDistance: 0.42, aperture: 0.003, exposure: 1, maxBounces: 12},
};
