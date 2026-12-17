import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 11}),

    uiParams: {
        aperture: 0,
        focusDistance: 14.92,
        exposure: 1,
        fov: 66,
        maxBounces: 12,
    },

    values: {
        lineRadius: 0.02,
        ringRadius: 0.01,
        shellDepth: 0.02,
        roomLight: 0.5,
        floorColor: [0.1006, 0.1194, 0.1412],
        warmColor: [0.1006, 0.1194, 0.1412],
        coolColor: [0.1006, 0.1194, 0.1412],
        wallColor: [0.1006, 0.1194, 0.1412],
    },
};
