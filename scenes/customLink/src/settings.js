import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.9, 0], distance: 8, azimuth: 24, elevation: 21}),
    aspect: 1.5,
    uiParams: {fov: 31, focusDistance: 8, aperture: 0, exposure: 1},
};
