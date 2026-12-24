import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 5.2, azimuth: 36, elevation: 9}),
    aspect: 1.25,
    uiParams: {fov: 31, aperture: 0, focusDistance: 4.8, exposure: 1, maxBounces: 7},
};
