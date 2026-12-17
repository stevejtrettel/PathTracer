import {orbitView} from '../../../js/Camera.js';

// Look down 24° at a point 0.66 units above the floor.
export default {
    camera: orbitView({target: [0, 0.66, 0], distance: 8, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 37, focusDistance: 8, aperture: 0, exposure: 1},
};
