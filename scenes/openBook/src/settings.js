import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 11, elevation: 24}),
    aspect: 1.06,
    uiParams: {fov: 36, focalLength: 11, aperture: 0, exposure: 1, maxBounces: 6},
};
