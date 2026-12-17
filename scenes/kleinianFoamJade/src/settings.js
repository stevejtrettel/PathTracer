import {orbitView} from '../../../js/Camera.js';

export default {
    camera: orbitView({target: [-2, 0, -2], distance: 8}),
    aspect: 4/3,
    uiParams: {
        aperture: 0,
        focusDistance: 5,
        cameraVisibleLights: false,
        fov: 37,
        exposure: 1,
        maxBounces: 50,
    },
    values: {jade: true},
};
