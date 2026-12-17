import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, -1.629271, 1.942544], distance: 3, elevation: 55, up: 'z'}),
    aspect: 16/9,
    uiParams: {fov: 69, aperture: 0, focusDistance: 3, exposure: 1, maxBounces: 5},
};
