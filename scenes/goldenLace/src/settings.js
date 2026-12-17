import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4, elevation: -32}),
    aspect: 1.2,
    uiParams: {fov: 34, aperture: 0, focusDistance: 4, exposure: 1, maxBounces: 5},
};
