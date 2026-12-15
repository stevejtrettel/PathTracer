import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1.17, 0], distance: 10, elevation: 16}),
    aspect: 2,
    uiParams: {fov: 34, focalLength: 10, aperture: 0, exposure: 1},
};
