import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 9, elevation: 21}),
    aspect: 1.9,
    uiParams: {
        fov: 38, focusDistance: 9, aperture: 0.01, exposure: 1, maxBounces: 6,
    },
};
