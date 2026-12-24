import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.6, 0], distance: 9.7, elevation: 10, azimuth: 0}),
    aspect: 1.5,
    uiParams: {fov: 41, aperture: 0.105, focusDistance: 9.15, exposure: 1.05, maxBounces: 22},
};
