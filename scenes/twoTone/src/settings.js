import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.75, 0], distance: 10, elevation: 34}),
    aspect: 2,
    uiParams: {fov: 37, focusDistance: 10, aperture: 0, exposure: 1},
};
