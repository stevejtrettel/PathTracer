import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.17, 0], distance: 21.5, elevation: 16}),
    aspect: 2,
    uiParams: {fov: 16, focusDistance: 21.5, aperture: 0, exposure: 1},
};
