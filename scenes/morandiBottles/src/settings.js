import {orbitView} from '../../../js/Camera.js';

// Level with the shelf, as the paintings are.
export default {
    camera: orbitView({target: [0, 1.05, 0], distance: 11, elevation: 6}),
    aspect: 1.25,
    uiParams: {fov: 26, focusDistance: 11, aperture: 0.02, exposure: 1, maxBounces: 8},
};
