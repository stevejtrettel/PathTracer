import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({position: [0.008, 0.002, 0.055], elevation: -21, azimuth: 2}),
    aspect: 0.83,
    uiParams: {fov: 88, focusDistance: 0.4, aperture: 0, exposure: 1, maxBounces: 14},
};
