import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.76, 0.19, 0], distance: 12.6, elevation: 0, azimuth: 0}),
    aspect: 1.25,
    uiParams: {fov: 36, focusDistance: 12.1, aperture: 0.073, exposure: 1, maxBounces: 7},
};
