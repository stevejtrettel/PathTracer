import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({position: [0, 1.8, 10], elevation: 15}),
    aspect: 1.6,
    uiParams: {fov: 62, focusDistance: 10, aperture: 0, exposure: 1, maxBounces: 3},
};
