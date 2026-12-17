import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 0.0001, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 60, focusDistance: 0.15, aperture: 0.00014, exposure: 1, maxBounces: 8},
};
