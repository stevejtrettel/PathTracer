import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 2.6, 0], distance: 11}),

    uiParams: {
        aperture: 0,
        focusDistance: 14.92,
        exposure: 1,
        fov: 34,
        maxBounces: 24,
    },
};
