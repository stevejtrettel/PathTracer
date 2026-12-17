import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.2, 0], distance: 20, elevation: 76}),
    aspect: 1.5,
    uiParams: {fov: 24, focusDistance: 20, aperture: 0, exposure: 1, maxBounces: 8},
};
