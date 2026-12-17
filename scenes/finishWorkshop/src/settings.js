import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.045, 0.14], distance: 11, elevation: -20}),
    aspect: 1.48,
    uiParams: {fov: 25, aperture: 0, focusDistance: 11, exposure: 1, maxBounces: 5},
};
