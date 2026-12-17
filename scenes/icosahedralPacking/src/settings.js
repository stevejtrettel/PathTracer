import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 8.7, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 19, focusDistance: 7.93, aperture: 0.014, exposure: 1, maxBounces: 5},
};
