import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0.56, 0.68], distance: 3.1, azimuth: 0, elevation: 17,
    }),
    aspect: 16/9,
    uiParams: {fov: 65, aperture: 0.005, focusDistance: 2.5, exposure: 1, maxBounces: 5},
};
