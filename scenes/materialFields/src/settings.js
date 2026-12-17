import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.04, 0], distance: 13, elevation: 16}),
    aspect: 2.38,
    uiParams: {fov: 32, aperture: 0, focusDistance: 13, exposure: 1, maxBounces: 6},
};
