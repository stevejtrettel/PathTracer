import {orbitView} from '../../../js/Camera.js';

// Look down the threefold axis when the four boundary traces agree.
export default {
    camera: orbitView({distance: 17, azimuth: 45, elevation: 35.26439}),
    aspect: 1,
    uiParams: {fov: 37, focusDistance: 17, aperture: 0, exposure: 1, maxBounces: 6},
};
