import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4.5, elevation: -37}),
    aspect: 1.15,
    uiParams: {fov: 29, aperture: 0, focusDistance: 4.5, exposure: 1, maxBounces: 4},
};
