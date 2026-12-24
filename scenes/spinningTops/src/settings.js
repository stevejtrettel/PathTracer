import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.67, 0.14], distance: 9, azimuth: -5, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 29, focusDistance: 9, aperture: 0.045, exposure: 1, maxBounces: 10},
};
