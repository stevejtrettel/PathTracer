import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.115, 0.062, -0.529], distance: 0.505}),
    aspect: 1.4,
    uiParams: {fov: 90, aperture: 0.0035, focusDistance: 0.505, exposure: 1, maxBounces: 5},
};
