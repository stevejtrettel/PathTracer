// Look down at the setting from 25 degrees above the table.
const tilt = 25 * Math.PI / 180;
const c = Math.cos(tilt), s = Math.sin(tilt);

export default {
    camera: {
        position: [0, 0.60 + 9*s, 9*c],
        facing: [1, 0, 0, 0, c, s, 0, -s, c],
    },
    aspect: 3/2,
    uiParams: {fov: 33, focalLength: 9, aperture: 0, exposure: 1, maxBounces: 12},
};
