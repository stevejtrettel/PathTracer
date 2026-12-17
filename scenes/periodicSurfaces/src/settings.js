import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 14}),
    aspect: 3,
    uiParams: {fov: 29, focusDistance: 14, aperture: 0, exposure: 1, maxBounces: 5},
};
