import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-1.23, 0.58, 0], distance: 2.45, azimuth: -27, elevation: 6}),
    aspect: 1.5,
    uiParams: {fov: 51, aperture: 0, focusDistance: 2.45, exposure: 1, maxBounces: 7},
};
