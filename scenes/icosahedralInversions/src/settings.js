import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 3.96, azimuth: 0, elevation: 0}),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 3.35, aperture: 0.003, exposure: 1, maxBounces: 8},
};
