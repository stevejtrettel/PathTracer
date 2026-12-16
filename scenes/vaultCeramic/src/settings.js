const tilt = 90 * Math.PI / 180;
const s = Math.sin(tilt), c = Math.cos(tilt);
export default {
    camera: {
        position: [Math.cos(Math.PI/5), Math.cos(Math.PI/5), 1.24],
        facing: [1, 0, 0, 0, s, -c, 0, c, s],
    },
    aspect: 1.25,
    uiParams: {fov: 92, aperture: 0.0006, focalLength: 1.21, exposure: 1.1, maxBounces: 7},
};
