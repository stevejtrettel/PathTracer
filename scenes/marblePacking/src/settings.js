import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.26, 0.18, 0], distance: 3.15, azimuth: -8, elevation: 31, roll: 11, up: 'z'}),
    aspect: 1.55,
    uiParams: {cameraVisibleLights: false, fov: 31, focusDistance: 3.15, aperture: 0.009, exposure: 1, maxBounces: 6},
};
