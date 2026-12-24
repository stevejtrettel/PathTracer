import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 10, azimuth: 0, elevation: 6}),
    aspect: 2,
    uiParams: {fov: 24, focusDistance: 10, aperture: 0, exposure: 1, dispersion: 0.16},
};
