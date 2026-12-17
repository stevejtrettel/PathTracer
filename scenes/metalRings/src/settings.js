import {orbitView} from '../../../js/Camera.js';

// Look down 13° at a point 0.82 units above the floor.
export default {
    camera: orbitView({target: [0, 0.82, 0], distance: 9, elevation: 13}),
    aspect: 1.5,
    uiParams: {fov: 38, focusDistance: 9, aperture: 0, exposure: 1},
};
