import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 3, azimuth: 45, elevation: 35.26439}),
    aspect: 1,
    uiParams: {fov: 33, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 5},
};
