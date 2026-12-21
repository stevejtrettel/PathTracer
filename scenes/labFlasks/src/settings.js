import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.15, 0.85, 0], distance: 12, azimuth: 4, elevation: 14}),
    aspect: 1.5,
    uiParams: {fov: 30, focusDistance: 11.6, aperture: 0.05, exposure: 1, maxBounces: 28},
};
