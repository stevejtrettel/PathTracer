import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0.14], distance: 11, elevation: -26}),
    aspect: 1.94,
    uiParams: {fov: 33, aperture: 0, focusDistance: 11, exposure: 1, maxBounces: 5},
};
