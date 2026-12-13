const angle = 17*Math.PI/180;
const s = Math.sin(angle), c = Math.cos(angle);
export default {
    camera: {position: [0,-4*s,4*c], facing: [1,0,0, 0,c,-s, 0,s,c]},
    aspect: 1,
    uiParams: {fov: 31, aperture: 0, focalLength: 4, exposure: 1, maxBounces: 4},
};
