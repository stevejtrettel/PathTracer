import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.57, 0], distance: 10, elevation: 23}),
    aspect: 1.5,
    uiParams: {fov: 27, focusDistance: 8.75, aperture: 0.105, exposure: 1, maxBounces: 9},
};
