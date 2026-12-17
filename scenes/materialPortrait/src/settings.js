import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.3, 0.1], distance: 21, elevation: 72}),
    aspect: 1.4,
    uiParams: {fov: 20, focusDistance: 21, aperture: 0, exposure: 1},
};
