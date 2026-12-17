import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 19}),
    aspect: 3/2,
    uiParams: {fov: 17.7, focusDistance: 19, aperture: 0, exposure: 1, maxBounces: 5},
};
