import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.1, 0], distance: 10, elevation: 24}),
    aspect: 2,
    uiParams: {fov: 43, focusDistance: 10, aperture: 0, exposure: 1},
};
