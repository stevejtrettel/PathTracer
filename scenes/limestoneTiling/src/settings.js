import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0,0,0], distance: 3, elevation: 31, azimuth: 19}),
    aspect: 1.5,
    uiParams: {fov: 46, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 4},
};
