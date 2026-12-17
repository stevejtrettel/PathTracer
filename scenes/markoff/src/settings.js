import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 17}),
    aspect: 1,
    uiParams: {fov: 44, focusDistance: 17, aperture: 0, exposure: 1, maxBounces: 6},
};
