import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0.565, 0.68], distance: 3.1, azimuth: 0, elevation: 2,
    }),
    aspect: 16/9,
    uiParams: {fov: 80, aperture: 0.003, focusDistance: 2.5, exposure: 1, maxBounces: 5},
};
