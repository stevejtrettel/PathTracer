import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6, elevation: -52}),
    aspect: 1,
    uiParams: {fov: 28, focusDistance: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
