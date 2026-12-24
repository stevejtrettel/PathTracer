import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.5, 0], distance: 10, elevation: -16, azimuth: 0}),
    aspect: 1.38,
    uiParams: {fov: 63, focusDistance: 10, aperture: 0, exposure: 1, maxBounces: 2},
};
