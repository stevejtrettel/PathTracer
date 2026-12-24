import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.3, 0], distance: 10, azimuth: 47, elevation: -7}),
    aspect: 2,
    uiParams: {fov: 32, focusDistance: 10, aperture: 0, exposure: 1},
};
