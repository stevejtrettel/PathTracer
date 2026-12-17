import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-2, 0, 0], distance: 13}),

    uiParams: {
        aperture: 0,
        focusDistance: 7,
        exposure: 1,
        fov: 45,
    },

    values: {
        mass: 0.25,
    },
};
