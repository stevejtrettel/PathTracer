import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 10, elevation: 16}),
    aspect: 2,
    uiParams: {fov: 41, focusDistance: 10, aperture: 0, exposure: 1},
};
