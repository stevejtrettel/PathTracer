import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.14, 0], distance: 8.85, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 36, focusDistance: 8.85, aperture: 0, exposure: 1, maxBounces: 6},
};
