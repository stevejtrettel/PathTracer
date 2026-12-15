import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.65, 0], distance: 10, elevation: 30}),
    aspect: 2,
    uiParams: {fov: 38, focalLength: 10, aperture: 0, exposure: 1},
};
