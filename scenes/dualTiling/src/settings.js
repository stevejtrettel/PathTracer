import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 3.62, azimuth: 0, elevation: 4}),
    aspect: 1.5,
    uiParams: {fov: 26, aperture: 0, focusDistance: 3.62, exposure: 1, maxBounces: 7},
};
