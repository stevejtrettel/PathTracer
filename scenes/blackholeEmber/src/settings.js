import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 13, elevation: 10, roll: -12}),
    uiParams: {aperture: 0, focusDistance: 13, exposure: 1, fov: 36},
};
