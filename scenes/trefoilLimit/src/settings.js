import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.055, 0.13, 0], distance: 4.1}),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 4.1, aperture: 0.003, exposure: 1, maxBounces: 8},
};
