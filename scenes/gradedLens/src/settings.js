import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 10}),
    aspect: 2,
    uiParams: {fov: 29, focusDistance: 10, aperture: 0, exposure: 1},
};
