import {orbitView} from '../../../js/Camera.js';

// Look down into the bowl while keeping the window visible in the glass.
export default {
    camera: orbitView({target: [0, 0.6, 0], distance: 8, elevation: 22}),
    aspect: 1.5,
    uiParams: {fov: 40, focusDistance: 7.7, aperture: 0.055, exposure: 1, maxBounces: 16},
};
