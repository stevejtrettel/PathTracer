import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.809017, 0.809017, 0], distance: 1.24}),
    aspect: 1.25,
    uiParams: {fov: 92, aperture: 0.0006, focusDistance: 1.21, exposure: 1.1, maxBounces: 7},
};
