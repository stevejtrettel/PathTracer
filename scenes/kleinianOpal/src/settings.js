import {orbitView} from '../../../js/Camera.js';

// The roll puts the opposed curls on a diagonal.
const camera = orbitView({
    target: [-2.5084257, -0.031294, 0],
    distance: 1.5247455,
    azimuth: 56.79755,
    elevation: 1.73492,
    roll: 29.598,
});

export default {
    camera,
    aspect: 16/9,
    uiParams: {fov: 34, focusDistance: 0.394, aperture: 0.0042, exposure: 1, maxBounces: 8},
};
