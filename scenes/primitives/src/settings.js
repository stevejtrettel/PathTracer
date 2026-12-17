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

    values: {
        solidSize: 1.1,
        coneTop: 0.35,
        rimRound: 0.12,
        tubeRadius: 0.38,
        capRadius: 0.42,
        frameEdge: 0.11,
        hourFlare: 0.8,
        roomLight: 0.5,
        floorColor: [0.1006, 0.1194, 0.1412],
        warmColor: [0.1006, 0.1194, 0.1412],
        coolColor: [0.1006, 0.1194, 0.1412],
        wallColor: [0.1006, 0.1194, 0.1412],
    },
};
