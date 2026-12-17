import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 14}),
    aspect: 4,
    uiParams: {fov: 38, focusDistance: 14, aperture: 0, exposure: 1, maxBounces: 5},
};
