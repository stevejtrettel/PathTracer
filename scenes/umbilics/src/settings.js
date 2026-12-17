import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 7.25, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 29, focusDistance: 6.55, aperture: 0.002, exposure: 1, maxBounces: 7},
};
