import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.1, 0.8, 0.2], distance: 12.5, azimuth: 6, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 32, focusDistance: 12, aperture: 0.09, exposure: 1, maxBounces: 20},
};
