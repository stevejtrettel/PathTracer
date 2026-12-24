import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 5.85, elevation: 10, azimuth: -14, roll: -18}),
    aspect: 1.9,
    uiParams: {aperture: 0.045, focusDistance: 5.8, exposure: 1, fov: 69, maxBounces: 2},
};
