import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 0.57, elevation: 20, azimuth: 35}),
    aspect: 1.4,
    uiParams: {fov: 116, focusDistance: 1, aperture: 0.0035, exposure: 1, maxBounces: 7},
};
