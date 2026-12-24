import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.93, 0], distance: 8, elevation: 17, azimuth: 0}),
    aspect: 1.5,
    uiParams: {fov: 39, focusDistance: 7.6, aperture: 0.055, exposure: 1, maxBounces: 16},
};
