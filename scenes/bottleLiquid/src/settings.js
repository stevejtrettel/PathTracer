import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.2, 0], distance: 10, azimuth: 0, elevation: 9}),
    aspect: 2,
    uiParams: {fov: 33, focusDistance: 10, aperture: 0, exposure: 1, maxBounces: 24},
};
