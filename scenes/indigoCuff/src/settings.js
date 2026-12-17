import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4, elevation: 23}),
    aspect: 1.4,
    uiParams: {fov: 35, aperture: 0, focusDistance: 4, exposure: 1, maxBounces: 6},
};
