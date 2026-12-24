import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({distance: 9, elevation: -36}),
    aspect: 1.65,
    values: {kerf: 0.018, tileLift: 0, stock: 0.083, tableFinish: 1},
    uiParams: {fov: 33, aperture: 0, focusDistance: 9, exposure: 1.08, maxBounces: 5},
};
