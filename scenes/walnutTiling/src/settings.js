import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.09, 0, 0.26], distance: 3.48, elevation: 39, azimuth: 19}),
    aspect: 1.5,
    uiParams: {fov: 46, aperture: 0, focusDistance: 3.48, exposure: 1, maxBounces: 4},
};
