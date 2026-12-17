import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.57, 0], distance: 13, elevation: 26}),
    aspect: 1.5,
    uiParams: {fov: 27.5, focusDistance: 13, aperture: 0, exposure: 1, maxBounces: 8},
};
