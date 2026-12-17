import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6, azimuth: 4, elevation: 9, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 29, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
