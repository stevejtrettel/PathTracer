import {orbitView} from '../../../js/Camera.js';

// A view down across the board, focused on the marbles in the channel.
export default {
    camera: orbitView({target: [0.5, 0.6, 1.95], distance: 13.4, azimuth: 2, elevation: 44}),
    aspect: 1.5,
    uiParams: {fov: 42, focusDistance: 12, aperture: 0.06, exposure: 1, maxBounces: 24},
};
