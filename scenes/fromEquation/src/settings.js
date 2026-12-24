import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.08, 0], distance: 8, azimuth: 15, elevation: 17}),
    aspect: 1.5,
    uiParams: {fov: 35, focusDistance: 8, aperture: 0, exposure: 1},
};
