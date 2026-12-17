import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 2.4}),

    uiParams: {
        aperture: 0.02,
        focusDistance: 2.16,
        exposure: 1,
        fov: 21,
    },

    values: {
        breath: 0.5,
    },
};
