import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.16, 0], distance: 10, elevation: 13}),
    aspect: 1.6,
    uiParams: {fov: 30.5, focusDistance: 10, aperture: 0, exposure: 1, maxBounces: 10},
};
