import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0.18, 1.73, 0], distance: 10.25, elevation: 21}),
    aspect: 1.25,
    uiParams: {fov: 36, focusDistance: 9.8, aperture: 0.045, exposure: 1, maxBounces: 6},
};
