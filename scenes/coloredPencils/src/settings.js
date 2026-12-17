import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [3.12, 0.34, 0.22], distance: 12, azimuth: 21, elevation: 44}),
    aspect: 2,
    uiParams: {fov: 30.5, focusDistance: 12, aperture: 0, exposure: 1},
};
