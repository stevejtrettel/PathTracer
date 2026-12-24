import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [0, 0, 0], distance: 10, azimuth: 0, elevation: 6}),
    aspect: 2,
    values: {studioKey: 7, studioRim: 6, studioFill: 1.5},
    uiParams: {fov: 30, focusDistance: 10, aperture: 0, exposure: 1},
};
