import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.135, -0.168, 0.12], distance: 2.5, elevation: -57, azimuth: -23}),
    aspect: 1.5,
    uiParams: {fov: 24, aperture: 0.008, focusDistance: 2.5, exposure: 0.78, maxBounces: 5},
};
