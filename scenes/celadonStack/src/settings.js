import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.84, 0], distance: 9, elevation: 25}),
    aspect: 1.5,
    uiParams: {fov: 31, focusDistance: 8.35, aperture: 0.105, exposure: 1, maxBounces: 10},
};
