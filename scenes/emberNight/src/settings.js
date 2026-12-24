import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.12, 0.88, 0], distance: 6.7, elevation: 7, azimuth: -4}),
    aspect: 1.4,
    uiParams: {fov: 34, focusDistance: 6.38, aperture: 0.123, exposure: 1, maxBounces: 9},
};
