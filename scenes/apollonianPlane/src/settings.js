import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 7, azimuth: 8, elevation: -39}),
    aspect: 1.25,
    uiParams: {fov: 43, focusDistance: 7, aperture: 0.006, exposure: 1, maxBounces: 5},
};
