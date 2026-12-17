import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 4.4, 0], distance: 28}),

    uiParams: {
        aperture: 0,
        focusDistance: 13,
        exposure: 1,
        fov: 40,
        maxBounces: 6,
    },
};
