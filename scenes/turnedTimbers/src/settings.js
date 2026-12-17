import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.46, 0], distance: 10, elevation: 38}),
    aspect: 1.4,
    uiParams: {fov: 31, focusDistance: 10, aperture: 0, exposure: 1},
};
