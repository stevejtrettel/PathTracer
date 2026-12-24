import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.42, 1.03, 0], distance: 8, azimuth: -6, elevation: 6}),
    aspect: 1.4,
    uiParams: {fov: 36, focusDistance: 7.5, aperture: 0.115, exposure: 1, maxBounces: 24},
};
