import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 1, 0], distance: 5.4, elevation: 24}),
    aspect: 1,
    uiParams: {fov: 30, focusDistance: 5.4, aperture: 0.003, exposure: 0.63, maxBounces: 12},
    values: {studioKey: 5, studioRim: 14, studioFill: 0.55},
};
