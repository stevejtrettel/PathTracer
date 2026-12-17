import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.92, 0], distance: 7, elevation: 14}),
    aspect: 1.5,
    uiParams: {
        fov: 33,
        focusDistance: 6.8,
        aperture: 0.055,
        maxBounces: 12,
        exposure: 1,
    },
};
