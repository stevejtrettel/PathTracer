import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6.95, azimuth: -30, elevation: 22, roll: 38}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 32, focusDistance: 6.95, aperture: 0, exposure: 1, maxBounces: 6},
};
