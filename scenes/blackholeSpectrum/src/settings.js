import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.65, 0], distance: 8.8, elevation: 25, azimuth: 0}),
    aspect: 1.12,
    uiParams: {fov: 54, focusDistance: 8.8, aperture: 0, exposure: 1, maxBounces: 2},
};
