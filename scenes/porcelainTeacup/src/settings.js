import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.14, 0.63, 0], distance: 16, elevation: 19}),
    aspect: 2,
    uiParams: {fov: 29, focusDistance: 16, aperture: 0, exposure: 1.25, maxBounces: 16},
};
