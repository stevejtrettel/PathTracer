import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 9}),
    aspect: 2,
    uiParams: {fov: 24, focusDistance: 9, aperture: 0, exposure: 1, maxBounces: 12},
};
