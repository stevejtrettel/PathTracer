import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 17, azimuth: 32.085637, elevation: 22.345354}),
    aspect: 1,
    uiParams: {fov: 32, aperture: 0, focusDistance: 17, exposure: 1, maxBounces: 5},
};
