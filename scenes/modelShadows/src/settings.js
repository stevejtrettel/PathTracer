import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-0.36, 0, 0.50], distance: 7, elevation: 22, up: 'z'}),
    aspect: 1.7,
    uiParams: {
        fov: 42,
        focusDistance: 7,
        aperture: 0,
        exposure: 1,
        maxBounces: 4,
        aimLights: true,
    },
};
