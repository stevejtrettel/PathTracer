import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 5.1}),
    aspect: 1.25,
    uiParams: {fov: 24, focusDistance: 5.1, aperture: 0, exposure: 1, maxBounces: 10},
};
