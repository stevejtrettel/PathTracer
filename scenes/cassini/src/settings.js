import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 6, elevation: 16}),
    aspect: 1.6,
    uiParams: {fov: 35, focusDistance: 6, aperture: 0, exposure: 1},
};
