import {orbitView} from '../../../js/Camera.js';

export default {
    // Look down a symmetry axis of the central heptagon.
    camera: orbitView({
        target: [0, 0, -0.84],
        distance: 12,
        azimuth: -90 / 7,
        elevation: 13.5,
        up: 'z',
    }),
    aspect: 1.28,
    uiParams: {
        fov: 30,
        focusDistance: 12,
        aperture: 0,
        exposure: 1,
        maxBounces: 5,
        aimLights: true,
    },
};
