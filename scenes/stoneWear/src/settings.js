import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0.3], distance: 18, elevation: -29}),
    aspect: 1.35,
    uiParams: {fov: 20.5, aperture: 0, focusDistance: 18, exposure: 1, maxBounces: 5},
};
