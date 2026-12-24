import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.08, 0], distance: 6, azimuth: 25, elevation: 23}),
    aspect: 1.5,
    uiParams: {fov: 46, aperture: 0, focusDistance: 6, exposure: 1, maxBounces: 7},
};
