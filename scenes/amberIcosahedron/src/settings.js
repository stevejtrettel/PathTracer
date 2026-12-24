import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.727, 0], distance: 4.2, azimuth: 0, elevation: 18}),
    aspect: 1.5,
    uiParams: {fov: 43, aperture: 0.02, focusDistance: 3.95, exposure: 1, maxBounces: 10},
};
