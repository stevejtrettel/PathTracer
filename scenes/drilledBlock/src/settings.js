import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 6, elevation: 16}),
    aspect: 1.5,
    uiParams: {fov: 36, focusDistance: 6, aperture: 0, exposure: 1},
};
