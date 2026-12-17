import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.5, 0], distance: 6.2, azimuth: 27, elevation: 16}),

    uiParams: {
        aperture: 0,
        focusDistance: 6.2,
        exposure: 1,
        fov: 38,
    },
};
