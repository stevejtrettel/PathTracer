import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 7.25}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 29, focusDistance: 6.55, aperture: 0.002, exposure: 1, maxBounces: 7},
};
