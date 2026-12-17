import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6, azimuth: -10, elevation: 58, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 32, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
