import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.122, -0.56], distance: 0.405, azimuth: 0, elevation: 0}),
    aspect: 1.4,
    uiParams: {fov: 113, aperture: 0.001, focusDistance: 0.46, exposure: 1, maxBounces: 6},
};
