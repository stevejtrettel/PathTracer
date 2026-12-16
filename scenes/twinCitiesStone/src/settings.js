const tilt = 42 * Math.PI / 180;
const s = Math.sin(tilt), c = Math.cos(tilt);
export default {
    camera: {
        position: [0, -0.63, 1.16],
        facing: [1, 0, 0, 0, s, -c, 0, c, s],
    },
    aspect: 16/9,
    uiParams: {fov: 92, aperture: 0.003, focalLength: 1.17, exposure: 1.32, maxBounces: 5},
};
