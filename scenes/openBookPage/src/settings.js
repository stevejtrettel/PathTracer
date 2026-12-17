import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.4, 0.14, 0], distance: 11, elevation: 14}),
    aspect: 1.25,
    uiParams: {fov: 39, focusDistance: 11, aperture: 0, exposure: 1, maxBounces: 6},
};
