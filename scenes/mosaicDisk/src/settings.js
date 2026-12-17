import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0,0,0.53], distance: 5.4, elevation: 39, azimuth: 15}),
    aspect: 1.5,
    uiParams: {fov: 46, aperture: 0, focusDistance: 6, exposure: 1, maxBounces: 4},
};
