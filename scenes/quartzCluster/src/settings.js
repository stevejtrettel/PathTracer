import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.45, 0], distance: 11, azimuth: 10, elevation: 10}),
    aspect: 1.25,
    uiParams: {fov: 30, focusDistance: 11, aperture: 0.04, exposure: 1, maxBounces: 24},
};
