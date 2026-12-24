import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.14, 0], distance: 9, elevation: 14, azimuth: 0}),
    aspect: 1.5,
    uiParams: {fov: 33, focusDistance: 9, aperture: 0, exposure: 1},
};
