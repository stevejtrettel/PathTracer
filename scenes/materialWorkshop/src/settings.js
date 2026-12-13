const tilt = 26*Math.PI/180;
const c = Math.cos(tilt), s = Math.sin(tilt);
export default {
    camera: {position: [0,-11*s,0.14+11*c], facing: [1,0,0, 0,c,-s, 0,s,c]},
    aspect: 1.94,
    uiParams: {fov: 33, aperture: 0, focalLength: 11, exposure: 1, maxBounces: 5},
};
