import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 12.8, elevation: 24}),
    aspect: 2.4,
    uiParams: {fov: 32.8, focusDistance: 12.6, aperture: 0.024, exposure: 1, maxBounces: 9},
};
