import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.55, 0], distance: 15}),

    uiParams: {
        aperture: 0,
        focusDistance: 9,
        exposure: 1,
        fov: 54,
    },
};
