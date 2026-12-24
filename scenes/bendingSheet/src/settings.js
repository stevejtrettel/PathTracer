import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 7.6, azimuth: -24, elevation: 22}),
    aspect: 1.4,
    uiParams: {cameraVisibleLights: false, fov: 32, focusDistance: 7.6, aperture: 0, exposure: 1, maxBounces: 6},
};
