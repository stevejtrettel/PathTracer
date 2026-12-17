import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4.5, azimuth: -13, elevation: -12}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 42, focusDistance: 4.5, aperture: 0.012, exposure: 1, maxBounces: 7},
};
