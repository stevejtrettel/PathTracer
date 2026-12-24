import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.41, 0], distance: 9, elevation: 34}),
    aspect: 1.5,
    uiParams: {fov: 30, focusDistance: 8.37, aperture: 0.045, exposure: 1, maxBounces: 14},
};
