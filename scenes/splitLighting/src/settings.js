import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.83, 0], distance: 10, elevation: 22}),
    aspect: 2,
    uiParams: {fov: 35, focusDistance: 10, aperture: 0, exposure: 1},
};
