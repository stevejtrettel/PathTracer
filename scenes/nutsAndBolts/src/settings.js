import {orbitView} from '../../../js/Camera.js';

// Low and close, focused on the nut on the standing bolt.
export default {
    camera: orbitView({target: [0.1, 0.9, 0.3], distance: 12.5, azimuth: 8, elevation: 20}),
    aspect: 1.5,
    uiParams: {fov: 30, focusDistance: 12.5, aperture: 0.06, exposure: 1, maxBounces: 10},
};
