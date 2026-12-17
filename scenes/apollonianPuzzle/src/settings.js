import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 9, elevation: -36}),
    aspect: 1.65,
    values: {kerf: 0.026, tileLift: 0},
    uiParams: {fov: 33, aperture: 0, focusDistance: 9, exposure: 0.95, maxBounces: 5},
};
