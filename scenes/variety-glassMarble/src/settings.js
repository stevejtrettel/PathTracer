import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.5, 0], distance: 6.2, azimuth: 27, elevation: 16}),

    uiParams: {
        aperture: 0,
        focusDistance: 6.2,
        exposure: 1,
        fov: 38,
    },

    values: {
        veilScale: 0.45454545454545453,
        frontColor: [0.85, 0.28, 0.22],
        backColor: [0.9, 0.82, 0.3],
        veilGloss: 0.3,
        lampPower: 30,
        roomLight: 1,
        floorColor: [0.1006, 0.1194, 0.1412],
        warmColor: [0.1006, 0.1194, 0.1412],
        coolColor: [0.1006, 0.1194, 0.1412],
        wallColor: [0.1006, 0.1194, 0.1412],
    },
};
