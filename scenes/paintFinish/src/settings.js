import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.66, 0], distance: 8, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 37, focusDistance: 8, aperture: 0, exposure: 1},
};
