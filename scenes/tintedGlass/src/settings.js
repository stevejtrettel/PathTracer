import {orbitView} from '../../../js/Camera.js';

// Look down 12° at a point 0.76 units above the floor.
export default {
    camera: orbitView({target: [0, 0.76, 0], distance: 8, elevation: 12}),
    aspect: 1.5,
    uiParams: {fov: 35, focusDistance: 8, aperture: 0, exposure: 1, maxBounces: 16},
};
