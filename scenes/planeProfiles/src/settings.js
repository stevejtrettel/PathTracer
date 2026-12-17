import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.1, 0], distance: 17, elevation: 56}),
    aspect: 1.5,
    uiParams: {fov: 25, focusDistance: 17, aperture: 0, exposure: 1, maxBounces: 8},
};
