import {orbitView} from '../../../js/Camera.js';

// Look down 27° at a point 0.71 units above the floor.
export default {
    camera: orbitView({target: [0, 0.71, 0], distance: 9, elevation: 27}),
    aspect: 1.5,
    uiParams: {fov: 36, focusDistance: 9, aperture: 0, exposure: 1},
};
