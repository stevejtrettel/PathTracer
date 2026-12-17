import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 5.9, azimuth: 4, elevation: 12}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 34, focusDistance: 5.4, aperture: 0.01, exposure: 1, maxBounces: 7},
};
