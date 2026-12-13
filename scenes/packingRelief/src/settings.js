const angle = 37*Math.PI/180;
const s = Math.sin(angle), c = Math.cos(angle);
export default {
    camera: {position: [0,-4.5*s,4.5*c], facing: [1,0,0, 0,c,-s, 0,s,c]},
    aspect: 1.15,
    uiParams: {fov: 29, aperture: 0, focalLength: 4.5, exposure: 1, maxBounces: 4},
};
