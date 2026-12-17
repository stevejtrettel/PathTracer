import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 9}),
    aspect: 1.06,
    uiParams: {fov: 41, focusDistance: 9, aperture: 0, exposure: 1, maxBounces: 5},
};
