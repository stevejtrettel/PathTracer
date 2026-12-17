import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.94, 1.1], distance: 16, elevation: 39}),
    aspect: 2,
    uiParams: {fov: 35, focusDistance: 16, aperture: 0, exposure: 1.4},
};
