import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.12, 0], distance: 14, elevation: 70}),
    aspect: 1.5,
    uiParams: {fov: 19.5, focusDistance: 14, aperture: 0, exposure: 1, maxBounces: 8},
};
