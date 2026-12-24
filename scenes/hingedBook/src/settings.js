import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.55, 0], distance: 8, elevation: 42, azimuth: 67}),
    aspect: 1.5,
    uiParams: {fov: 40, focusDistance: 8, aperture: 0, exposure: 1},
};
