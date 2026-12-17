import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 10, elevation: 14}),
    aspect: 1.5,
    uiParams: {fov: 23, focusDistance: 10, aperture: 0, exposure: 1},
};
