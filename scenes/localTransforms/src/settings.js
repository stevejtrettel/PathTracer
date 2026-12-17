import {orbitView} from '../../../js/Camera.js';

// Look down 24° at a point 0.87 units above the floor.
export default {
    camera: orbitView({target: [0, 0.87, 0], distance: 6, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 39, focusDistance: 6, aperture: 0, exposure: 1},
};
