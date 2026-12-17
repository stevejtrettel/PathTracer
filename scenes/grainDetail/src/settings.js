import {orbitView} from '../../../js/Camera.js';

// Look down 37° at a point 0.26 units above the floor.
export default {
    camera: orbitView({target: [0, 0.26, 0], distance: 8, elevation: 37}),
    aspect: 1.5,
    uiParams: {fov: 40, focusDistance: 8, aperture: 0, exposure: 1},
};
