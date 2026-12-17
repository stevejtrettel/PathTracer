import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.69, -1], distance: 16, elevation: 40}),
    aspect: 1.5,
    uiParams: {fov: 35.5, focusDistance: 16, aperture: 0, exposure: 1, maxBounces: 8},
};
