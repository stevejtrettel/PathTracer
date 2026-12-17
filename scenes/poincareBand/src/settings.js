import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 5}),
    aspect: 2.25,
    uiParams: {fov: 55, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 4},
};
