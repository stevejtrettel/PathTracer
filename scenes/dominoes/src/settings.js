import {orbitView} from '../../../js/Camera.js';

// Over the shoulder of the player, focused on the line of play.
export default {
    camera: orbitView({target: [0, 0.3, 0.4], distance: 12.4, azimuth: 6, elevation: 30}),
    aspect: 1.5,
    uiParams: {fov: 38, focusDistance: 12.5, aperture: 0.13, exposure: 1, maxBounces: 10},
};
