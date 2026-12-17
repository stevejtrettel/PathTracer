import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 19}),
    aspect: 1,
    uiParams: {fov: 5.9, focusDistance: 19, aperture: 0, exposure: 1, maxBounces: 5},
};
