import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.07, 0.035], distance: 3.38, azimuth: 11, elevation: 23}),
    aspect: 1.5,
    uiParams: {fov: 54, aperture: 0, focusDistance: 3.38, exposure: 1, maxBounces: 7},
};
