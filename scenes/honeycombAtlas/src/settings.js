import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 48}),
    aspect: 1,
    uiParams: {fov: 9.95, focusDistance: 48, aperture: 0, exposure: 1, maxBounces: 5},
};
