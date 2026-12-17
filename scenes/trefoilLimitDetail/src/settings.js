import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.495, 0.706, 0.344], distance: 0.368, azimuth: 5, elevation: 8}),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 0.368, aperture: 0.0008, exposure: 1, maxBounces: 8},
};
