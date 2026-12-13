const tilt = 23 * Math.PI/180;
const s = Math.sin(tilt), c = Math.cos(tilt);
export default {
    camera: {position: [0,4*s,4*c], facing: [1,0,0, 0,c,s, 0,-s,c]},
    aspect: 1.4,
    uiParams: {fov: 35, aperture: 0, focalLength: 4, exposure: 1, maxBounces: 6},
};
