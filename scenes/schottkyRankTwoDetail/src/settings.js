import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [1.0117, 0.0014, 0], distance: 0.091, azimuth: -7, elevation: 15}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 44, focusDistance: 0.091, aperture: 0.00011, exposure: 1, maxBounces: 10},
};
