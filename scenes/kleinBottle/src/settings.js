import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 3.4, 0], distance: 15}),

    uiParams: {
        aperture: 0,
        focusDistance: 13,
        exposure: 1,
        fov: 42,
        maxBounces: 32,
    },

    values: {
        bottleSize: 0.9,
        wallThick: 0.05,
        roomLight: 0.5,
        floorColor: [0.1006, 0.1194, 0.1412],
        warmColor: [0.1006, 0.1194, 0.1412],
        coolColor: [0.1006, 0.1194, 0.1412],
        wallColor: [0.1006, 0.1194, 0.1412],
    },
};
