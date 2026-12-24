import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.22, 0], distance: 20, elevation: 49}),
    aspect: 1.5,
    uiParams: {fov: 18, focusDistance: 20, aperture: 0, exposure: 1, maxBounces: 8},
};
