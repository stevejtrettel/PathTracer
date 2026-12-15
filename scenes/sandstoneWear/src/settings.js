import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.2, 0], distance: 15, elevation: 14}),
    aspect: 1.5,
    uiParams: {fov: 24.5, focalLength: 15, aperture: 0, exposure: 1, maxBounces: 8},
};
