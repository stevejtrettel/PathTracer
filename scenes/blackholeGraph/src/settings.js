import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 13, elevation: 7, azimuth: -11, roll: -14}),
    aspect: 1.55,
    uiParams: {aperture: 0.118, focusDistance: 12.6, exposure: 1, fov: 44, maxBounces: 5},
};
