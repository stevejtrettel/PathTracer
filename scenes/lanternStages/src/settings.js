import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.08, 0], distance: 20, elevation: 17}),
    aspect: 1.5,
    uiParams: {fov: 23, focusDistance: 20, aperture: 0, exposure: 1, maxBounces: 8},
};
