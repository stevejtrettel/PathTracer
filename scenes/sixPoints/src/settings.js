import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 18.5, elevation: 12, target: [0, -0.28, 0]}),
    aspect: 1.5,
    uiParams: {fov: 28, focusDistance: 18.5, aperture: 0, exposure: 1, maxBounces: 6},
};
