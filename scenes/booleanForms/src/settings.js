import {orbitView} from '../../../js/Camera.js';

// Look down 24° at a point 0.61 units above the floor.
export default {
    camera: orbitView({target: [0, 0.61, 0], distance: 10, elevation: 24}),
    aspect: 1.5,
    uiParams: {fov: 40, focusDistance: 10, aperture: 0, exposure: 1},
};
