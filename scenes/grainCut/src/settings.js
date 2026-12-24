import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.56, 0], distance: 10, elevation: 38}),
    aspect: 2,
    uiParams: {fov: 39, focusDistance: 10, aperture: 0, exposure: 1},
};
