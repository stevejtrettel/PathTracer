import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 6.3}),
    aspect: 1.25,
    uiParams: {fov: 33, focusDistance: 6.15, aperture: 0.005, exposure: 1, maxBounces: 14},
};
