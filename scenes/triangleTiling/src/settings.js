import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 3}),
    aspect: 1,
    uiParams: {fov: 40, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 4},
};
