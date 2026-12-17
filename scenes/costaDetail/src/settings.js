import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.28, 0.04, 0], distance: 3.7, azimuth: 0, elevation: 14}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 36, focusDistance: 3.4, aperture: 0.026, exposure: 1, maxBounces: 7},
};
