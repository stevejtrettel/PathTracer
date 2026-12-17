import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4.4, azimuth: -8, elevation: 16}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 44, focusDistance: 4.4, aperture: 0.009, exposure: 1, maxBounces: 12},
};
