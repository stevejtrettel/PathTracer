import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 3.88, azimuth: 17, elevation: -8}),
    aspect: 1.5,
    uiParams: {fov: 48, aperture: 0, focusDistance: 3.88, exposure: 1, maxBounces: 7},
};
