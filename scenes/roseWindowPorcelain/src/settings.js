const tilt = 90 * Math.PI / 180;
const s = Math.sin(tilt), c = Math.cos(tilt);
export default {
    camera: {
        position: [0, -1.376382, 4.4],
        facing: [1, 0, 0, 0, s, -c, 0, c, s],
    },
    aspect: 1.25,
    uiParams: {fov: 56, aperture: 0.002, focalLength: 3.1, exposure: 1, maxBounces: 5},
};
