import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.64, 0], distance: 10, elevation: 21}),
    aspect: 2.28,
    uiParams: {fov: 29, aperture: 0, focusDistance: 10, maxBounces: 9, exposure: 1},
};
