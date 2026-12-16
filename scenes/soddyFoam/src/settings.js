import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 4, elevation: 4, azimuth: 26}),
    aspect: 1,
    uiParams: {fov: 31, aperture: 0, focalLength: 4, exposure: 1, maxBounces: 4},
};
