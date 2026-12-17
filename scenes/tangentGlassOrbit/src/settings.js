import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 8}),
    aspect: 1.25,
    uiParams: {fov: 34, aperture: 0, focusDistance: 6, exposure: 1, maxBounces: 80},
};
