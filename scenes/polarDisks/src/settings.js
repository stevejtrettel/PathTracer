import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 5.2, azimuth: 16, elevation: 17}),
    aspect: 1.25,
    uiParams: {fov: 32, aperture: 0.009, focusDistance: 4.8, exposure: 1, maxBounces: 12},
};
