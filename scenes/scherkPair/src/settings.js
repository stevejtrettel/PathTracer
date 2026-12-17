import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 10}),
    aspect: 1.95,
    uiParams: {
        fov: 34, focusDistance: 10, aperture: 0.01, exposure: 1, maxBounces: 6,
    },
};
