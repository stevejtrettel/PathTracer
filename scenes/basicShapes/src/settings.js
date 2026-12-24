import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.64, 0], distance: 10, elevation: 21}),
    aspect: 1.5,
    uiParams: {fov: 36, focusDistance: 10, aperture: 0, exposure: 1},
};
