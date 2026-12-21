import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.6, 0.2], distance: 11.5, azimuth: 5, elevation: 30}),
    aspect: 1.5,
    uiParams: {fov: 32, focusDistance: 11, aperture: 0.09, exposure: 1, maxBounces: 10},
};
