import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.74, 0], distance: 19, elevation: 41}),
    aspect: 1.5,
    uiParams: {fov: 30, focusDistance: 19, aperture: 0, exposure: 1, maxBounces: 8},
};
