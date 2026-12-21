import {orbitView} from '../../../js/Camera.js';

// Standing at the bar, looking down its length. The Negroni is nearest.
export default {
    camera: orbitView({target: [1.3, 3.7, -7], distance: 13.8, azimuth: -6, elevation: 6}),
    aspect: 1.4,
    uiParams: {fov: 68, focusDistance: 9.3, aperture: 0.13, exposure: 1, maxBounces: 32},
};
