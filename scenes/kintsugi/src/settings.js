import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.57, 0], distance: 18, elevation: 33}),
    aspect: 1.5,
    uiParams: {fov: 24, focusDistance: 18, aperture: 0, exposure: 1, maxBounces: 8},
};
