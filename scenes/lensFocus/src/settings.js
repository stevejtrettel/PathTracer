import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.58, 0], distance: 8, elevation: 15}),
    aspect: 1.5,
    uiParams: {
        fov: 34,  // horizontal field of view in degrees
        focusDistance: 7.55,  // near the front of the brass bead
        aperture: 0.26,  // radius of the lens opening
        exposure: 1,
    },
};
