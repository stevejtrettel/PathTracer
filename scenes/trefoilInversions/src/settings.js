import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.06, -0.068, 0], distance: 4.12, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 4.06, aperture: 0.003, exposure: 1, maxBounces: 8},
};
