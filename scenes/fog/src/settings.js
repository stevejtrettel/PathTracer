import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 2, 0], distance: 9}),

    uiParams: {
        aperture: 0,
        focusDistance: 10,
        exposure: 1,
        fov: 60,
    },
};
