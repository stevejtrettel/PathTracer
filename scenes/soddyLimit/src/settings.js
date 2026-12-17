import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4, elevation: -17}),
    aspect: 1,
    uiParams: {fov: 31, aperture: 0, focusDistance: 4, exposure: 1, maxBounces: 4},
};
