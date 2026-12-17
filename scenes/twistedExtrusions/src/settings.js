import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.2, 0], distance: 14, elevation: 26}),
    aspect: 1.5,
    uiParams: {fov: 26.5, focusDistance: 14, aperture: 0, exposure: 1, maxBounces: 8},
};
