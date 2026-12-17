import {orbitView} from '../../../js/Camera.js';

// Look down 14° at a point 1.14 units above the floor.
export default {
    camera: orbitView({target: [0, 1.14, 0], distance: 7, elevation: 14}),
    aspect: 1.5,
    uiParams: {fov: 36, focusDistance: 7, aperture: 0, exposure: 1},
};
