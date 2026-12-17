import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.58, 0], distance: 22, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 27, focusDistance: 22, aperture: 0, exposure: 1, maxBounces: 8},
};
