import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.12, 0], distance: 14, elevation: 12}),
    aspect: 2,
    uiParams: {fov: 29, focusDistance: 14, aperture: 0, exposure: 1.2, maxBounces: 16},
};
