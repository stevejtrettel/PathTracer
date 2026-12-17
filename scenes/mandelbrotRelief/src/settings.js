import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.52, 0, 0.26], distance: 6, azimuth: -23, elevation: 58, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 36, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
