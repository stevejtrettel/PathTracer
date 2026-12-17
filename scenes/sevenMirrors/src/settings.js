import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 4.65, azimuth: -14, elevation: 7}),
    aspect: 1.25,
    uiParams: {fov: 34, focusDistance: 4, aperture: 0, exposure: 1, maxBounces: 32},
};
