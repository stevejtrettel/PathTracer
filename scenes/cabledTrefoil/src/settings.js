import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 8}),
    aspect: 5/4,
    uiParams: {fov: 20.2, focusDistance: 8, aperture: 0, exposure: 1, maxBounces: 5},
};
