import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.22, 0], distance: 9, elevation: 38}),
    aspect: 1.5,
    uiParams: {fov: 28, focusDistance: 8.85, aperture: 0.08, exposure: 1, maxBounces: 16},
};
