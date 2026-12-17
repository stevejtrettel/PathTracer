import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0,0,0.79], distance: 5, elevation: 26, azimuth: 8}),
    aspect: 1.5,
    uiParams: {fov: 46, aperture: 0, focusDistance: 5, exposure: 1, maxBounces: 4},
};
