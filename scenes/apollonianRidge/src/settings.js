import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.16, -0.14, 0.125], distance: 2.5, elevation: -59}),
    aspect: 1.85,
    values: {steps:10,kerf:0.026},
    uiParams: {fov: 26, aperture: 0, focusDistance: 2.5, exposure: 0.94, maxBounces: 5},
};
