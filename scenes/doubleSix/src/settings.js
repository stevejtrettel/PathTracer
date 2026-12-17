import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 2.5}),
    aspect: 1.35,
    uiParams: {fov: 26, focusDistance: 2.5, aperture: 0, exposure: 1, maxBounces: 10},
};
