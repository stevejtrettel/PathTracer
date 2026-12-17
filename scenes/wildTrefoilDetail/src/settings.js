import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -0.34, 0], distance: 0.58, azimuth: -8, elevation: -24}),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 0.58, aperture: 0.00025, exposure: 1, maxBounces: 6},
    values: {depth: 2, width: 0.0022},
};
