import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 8, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 34, aperture: 0, focusDistance: 6, exposure: 1, maxBounces: 80},
};
