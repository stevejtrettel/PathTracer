import {orbitView} from '../../../js/Camera.js';

// Low and close, looking toward the sun, with the glass left of center so
// its colored shadow has room to fall.
export default {
    camera: orbitView({target: [1.2, 2.5, 0], distance: 16.5, azimuth: 6, elevation: 20}),
    aspect: 1.25,
    uiParams: {fov: 38, focusDistance: 16.1, aperture: 0.1, exposure: 1, maxBounces: 24},
};
