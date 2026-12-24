import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.14, 0], distance: 12.4, elevation: 6, azimuth: 12}),
    aspect: 1.75,
    uiParams: {aperture: 0.092, focusDistance: 12.1, exposure: 1, fov: 65, maxBounces: 4},
};
