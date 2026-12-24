import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 15, elevation: 6, roll: -29, azimuth: -77}),
    uiParams: {aperture: 0, focusDistance: 15, exposure: 1, fov: 45},
};
