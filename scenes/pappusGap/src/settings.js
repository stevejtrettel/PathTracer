import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.607, 0.672, 0], distance: 0.865}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 17, focusDistance: 0.473, aperture: 0.00065, exposure: 1, maxBounces: 12},
};
