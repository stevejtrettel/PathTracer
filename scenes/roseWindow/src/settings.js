const tilt = 55 * Math.PI / 180;
const s = Math.sin(tilt), c = Math.cos(tilt);
export default {
    camera: {
        position: [0, -3.35, 4.4],
        facing: [1, 0, 0, 0, s, -c, 0, c, s],
    },
    aspect: 16/9,
    uiParams: {fov: 69, aperture: 0, focalLength: 3, exposure: 1, maxBounces: 5},
};
