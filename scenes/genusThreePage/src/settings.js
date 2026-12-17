import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 8.15}),
    aspect: 1.25,
    uiParams: {fov: 36, focusDistance: 8.15, aperture: 0, exposure: 1, maxBounces: 6},
};
