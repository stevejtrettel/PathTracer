import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 11}),
    aspect: 1,
    uiParams: {fov: 39, focusDistance: 11, aperture: 0, exposure: 1, maxBounces: 5},
};
