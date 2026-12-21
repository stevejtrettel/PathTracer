import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.3, -0.25], distance: 12.5, azimuth: 0, elevation: 50}),
    aspect: 1.25,
    uiParams: {fov: 30, focusDistance: 12.4, aperture: 0.03, exposure: 1, maxBounces: 12},
};
