import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 1.8}),
    aspect: 1.25,
    uiParams: {fov: 44, aperture: 0.002, focusDistance: 1.49, exposure: 1, maxBounces: 5},
};
