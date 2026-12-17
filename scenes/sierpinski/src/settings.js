import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 3, azimuth: 59.587611, elevation: 8.021409}),
    aspect: 1,
    uiParams: {fov: 45, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 5},
};
