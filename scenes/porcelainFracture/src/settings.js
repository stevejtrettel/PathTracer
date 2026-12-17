import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.14, 0], distance: 17, elevation: 44}),
    aspect: 1.5,
    uiParams: {fov: 20.5, focusDistance: 17, aperture: 0, exposure: 1, maxBounces: 8},
};
