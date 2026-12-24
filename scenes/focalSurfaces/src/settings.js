import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 7.1, azimuth: 25, elevation: 24, roll: -24}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 32, focusDistance: 7.1, aperture: 0, exposure: 1, maxBounces: 6},
};
