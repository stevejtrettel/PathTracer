import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 20}),
    aspect: 1.2,
    uiParams: {fov: 46, focusDistance: 20, aperture: 0, exposure: 1, maxBounces: 8},
};
