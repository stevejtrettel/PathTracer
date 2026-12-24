import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({
        target: [0, 0.969, 0],
        distance: 0.398,
        azimuth: -55,
        elevation: 19,
    }),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 0.398, aperture: 0.00025, exposure: 1, maxBounces: 6},
    values: {depth: 4, cutoff: 0},
};
