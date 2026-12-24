import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 13, elevation: 6, azimuth: 37, roll: -15}),
    aspect: 1.55,
    uiParams: {aperture: 0, focusDistance: 13, exposure: 1, fov: 47},
};
