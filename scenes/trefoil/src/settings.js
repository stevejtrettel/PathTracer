import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 5.2, 0], distance: 20}),

    uiParams: {
        aperture: 0,
        focusDistance: 13,
        exposure: 1,
        fov: 42,
        maxBounces: 6,
    },
};
