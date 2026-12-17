import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.21, 0], distance: 10, elevation: 28}),
    aspect: 2,
    uiParams: {fov: 40, focusDistance: 10, aperture: 0, exposure: 1},
};
