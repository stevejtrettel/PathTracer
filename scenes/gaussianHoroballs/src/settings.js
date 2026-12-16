// Horizontal coordinates x,y. The ideal boundary is z=0.
const tilt = 25.5 * Math.PI / 180;
const s = Math.sin(tilt), c = Math.cos(tilt);
export default {
    camera: {
        position: [0, 0, 0.423],
        facing: [1, 0, 0, 0, s, -c, 0, c, s],
    },
    aspect: 1.6,
    uiParams: {fov: 72, aperture: 0.002, focalLength: 0.57, exposure: 1, maxBounces: 8},
};
