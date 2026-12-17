import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.97, 0], distance: 20, elevation: 25}),
    aspect: 1.5,
    uiParams: {fov: 28, focusDistance: 20, aperture: 0, exposure: 1, maxBounces: 8},
};
