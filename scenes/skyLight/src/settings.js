import {orbitView} from '../../../js/Camera.js';

// Look down 11° at a point 0.97 units above the floor.
export default {
    camera: orbitView({target: [0, 0.97, 0], distance: 7, elevation: 11}),
    aspect: 1.5,
    uiParams: {fov: 35, focusDistance: 7, aperture: 0, exposure: 1},
};
