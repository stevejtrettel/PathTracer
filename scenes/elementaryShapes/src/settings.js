import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.69, 0], distance: 21, elevation: 40}),
    aspect: 1.5,
    uiParams: {fov: 28.5, focusDistance: 21, aperture: 0, exposure: 1, maxBounces: 8},
};
