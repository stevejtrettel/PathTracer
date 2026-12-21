import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.8, 0.2], distance: 10.5, azimuth: 4, elevation: 18}),
    aspect: 1.5,
    uiParams: {fov: 30, focusDistance: 10.4, aperture: 0.07, exposure: 1, maxBounces: 10},
};
