import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.96, 0], distance: 10, elevation: 18}),
    aspect: 2,
    uiParams: {fov: 41, focusDistance: 10, aperture: 0, exposure: 1},
};
