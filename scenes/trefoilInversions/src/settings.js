import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [-0.009, -0.08, 0.014],
        distance: 3.319,
        azimuth: 6,
        elevation: 9,
        roll: -9,
    }),
    aspect: 1.25,
    uiParams: {fov: 40, focusDistance: 3.319, aperture: 0.003, exposure: 1, maxBounces: 8},
};
