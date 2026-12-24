import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.16, 0, 0], distance: 7.15, azimuth: 29, elevation: 24, roll: -24}),
    aspect: 1.25,
    uiParams: {cameraVisibleLights: false, fov: 32, focusDistance: 7.15, aperture: 0, exposure: 1, maxBounces: 6},
};
