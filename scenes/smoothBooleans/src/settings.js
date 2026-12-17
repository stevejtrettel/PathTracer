import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.43, 0], distance: 18, elevation: 37}),
    aspect: 1.5,
    uiParams: {fov: 29, focusDistance: 18, aperture: 0, exposure: 1, maxBounces: 8},
};
