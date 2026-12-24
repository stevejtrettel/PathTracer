import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.93, 0], distance: 6, elevation: 15, azimuth: 5}),
    aspect: 1.25,
    uiParams: {fov: 34, focusDistance: 5.75, aperture: 0.018, exposure: 1, maxBounces: 9},
};
