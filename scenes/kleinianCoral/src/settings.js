import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-2, 0, 0], distance: 6}),
    aspect: 4/3,
    uiParams: {aperture: 0, focusDistance: 5, exposure: 1, fov: 37},
};
