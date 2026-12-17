import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.88, 0], distance: 16, elevation: 42}),
    aspect: 1.5,
    uiParams: {fov: 28.5, focusDistance: 16, aperture: 0, exposure: 1, maxBounces: 8},
};
