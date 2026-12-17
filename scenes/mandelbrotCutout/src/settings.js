import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.58, 0, 0], distance: 6, azimuth: -18, elevation: 62, up: 'z'}),
    aspect: 1,
    uiParams: {fov: 31, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
