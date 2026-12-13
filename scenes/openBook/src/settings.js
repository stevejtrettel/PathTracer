const tilt = 24*Math.PI/180;
const c = Math.cos(tilt), s = Math.sin(tilt);
export default {
    camera: {position: [0,11*s,11*c], facing: [1,0,0, 0,c,s, 0,-s,c]},
    aspect: 1.06,
    uiParams: {fov: 36, focalLength: 11, aperture: 0, exposure: 1, maxBounces: 6},
};
