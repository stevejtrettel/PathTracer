import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 21, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 25, focusDistance: 21, aperture: 0, exposure: 1, maxBounces: 8},
};
