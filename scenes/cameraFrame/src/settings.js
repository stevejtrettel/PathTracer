import {orbitView} from '../../../js/Camera.js';

// The camera is 8 units from the center bead. Aim 15 degrees down.
export default {
    camera: orbitView({target: [0, 0.58, 0], distance: 8, elevation: 15}),
    aspect: 1.5,
    uiParams: {
        fov: 34,         // horizontal field of view in degrees
        focusDistance: 8,  // Focus Distance in the Camera tab
        aperture: 0,     // pinhole, everything is in focus
        exposure: 1,
    },
};
