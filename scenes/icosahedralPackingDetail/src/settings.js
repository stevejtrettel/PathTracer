import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.607, 0.795], distance: 0.49, azimuth: -38, elevation: -12}),
    aspect: 1.25,
    uiParams: {fov: 56, focusDistance: 0.49, aperture: 0.0013, exposure: 1, maxBounces: 5},
    values: {width: 0.0005},
};
