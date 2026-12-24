import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.36, 0.08, 0], distance: 1.72, azimuth: 18, elevation: 49}),
    aspect: 1.5,
    uiParams: {fov: 39, aperture: 0.012, focusDistance: 1.72, exposure: 1, maxBounces: 7},
};
