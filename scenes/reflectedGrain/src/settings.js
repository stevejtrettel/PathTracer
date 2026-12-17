import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.22, 0], distance: 10, elevation: 26}),
    aspect: 2,
    uiParams: {fov: 34, focusDistance: 10, aperture: 0, exposure: 1},
};
