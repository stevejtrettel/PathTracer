import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6, azimuth: 25, elevation: 28, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 33, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
