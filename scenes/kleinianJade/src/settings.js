import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-2, 0, -2], distance: 8}),
    aspect: 4/3,
    uiParams: {aperture: 0, focusDistance: 5, fov: 50, exposure: 1, maxBounces: 50},
};
