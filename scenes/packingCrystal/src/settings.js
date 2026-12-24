import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 5.25, azimuth: 14, elevation: 7, roll: -16}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 29, focusDistance: 5.25, aperture: 0, exposure: 1, maxBounces: 15},
};
