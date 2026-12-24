import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 7.6, azimuth: -22, elevation: 43, up: 'z'}),
    aspect: 1.25,
    uiParams: {fov: 34, focusDistance: 7.6, aperture: 0, exposure: 1, maxBounces: 5},
};
