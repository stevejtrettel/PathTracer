import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 0.175}),
    aspect: 1.4,
    uiParams: {fov: 77, aperture: 0.002, focusDistance: 0.64, exposure: 1, maxBounces: 5},
};
