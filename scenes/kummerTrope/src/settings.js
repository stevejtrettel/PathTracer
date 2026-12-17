import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 10}),
    aspect: 1.25,
    uiParams: {fov: 23, focusDistance: 10, aperture: 0, exposure: 1, maxBounces: 10},
};
