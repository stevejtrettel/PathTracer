import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.75, 0], distance: 9, elevation: 17}),
    aspect: 2,
    uiParams: {fov: 26, focusDistance: 9, aperture: 0, exposure: 1},
};
