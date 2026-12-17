import {orbitView} from '../../../js/Camera.js';

// Look down at the setting from 25 degrees above the table.
export default {
    camera: orbitView({target: [0, 0.6, 0], distance: 9, elevation: 25}),
    aspect: 3/2,
    uiParams: {fov: 33, focusDistance: 9, aperture: 0, exposure: 1, maxBounces: 12},
};
