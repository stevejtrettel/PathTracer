import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6, azimuth: 170, elevation: 30, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 28, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
