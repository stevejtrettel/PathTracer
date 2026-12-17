// The camera looks down from 19 units away, tilted 16 degrees off vertical.
const tilt = 16*Math.PI/180;
const c = Math.cos(tilt);
const s = Math.sin(tilt);

export default {
    camera: {
        position: [0, -0.06 - 19*s, 0.2 + 19*c],
        facing: [
            1, 0, 0,
            0, c, -s,
            0, s, c,
        ],
    },
    aspect: 1.34,
    uiParams: {fov: 19.8, aperture: 0, focusDistance: 19, exposure: 1, maxBounces: 5},
};
