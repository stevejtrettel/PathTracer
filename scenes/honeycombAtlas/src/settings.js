import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 19}),
    aspect: 16/9,
    uiParams: {fov: 31.8, focusDistance: 19, aperture: 0, exposure: 1, maxBounces: 5},
};
