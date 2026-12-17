import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0.239479, 0.377117], distance: 1.17, elevation: 42, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 92, aperture: 0.003, focusDistance: 1.17, exposure: 1.32, maxBounces: 5},
};
