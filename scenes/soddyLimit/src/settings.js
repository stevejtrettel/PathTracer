import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.89, 0], distance: 5.85, azimuth: -14, elevation: 53}),
    aspect: 1.35,
    uiParams: {fov: 30, aperture: 0.004, focusDistance: 5.53, exposure: 1, maxBounces: 6},
};
