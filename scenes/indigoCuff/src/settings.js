import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 4.45, elevation: 19, azimuth: 6}),
    aspect: 1.5,
    uiParams: {fov: 35, aperture: 0, focusDistance: 4, exposure: 1, maxBounces: 6},
};
