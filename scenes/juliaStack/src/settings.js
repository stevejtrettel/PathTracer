import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6, azimuth: 19, elevation: 36, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 37, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
