import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.65, 0], distance: 19, elevation: 39}),
    aspect: 1.5,
    uiParams: {fov: 28, focusDistance: 19, aperture: 0, exposure: 1, maxBounces: 8},
};
