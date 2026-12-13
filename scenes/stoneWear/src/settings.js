const tilt = 29*Math.PI/180;
const c = Math.cos(tilt), s = Math.sin(tilt);
export default {
    camera: {position: [0,-18*s,0.30+18*c], facing: [1,0,0, 0,c,-s, 0,s,c]},
    aspect: 1.35,
    uiParams: {fov: 20.5, aperture: 0, focalLength: 18, exposure: 1, maxBounces: 5},
};
