import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.48, 0], distance: 10, elevation: 30}),
    aspect: 1.6,
    uiParams: {fov: 35, focusDistance: 10, aperture: 0, exposure: 1},
};
