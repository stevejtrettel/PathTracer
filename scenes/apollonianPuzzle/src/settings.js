const angle = 36*Math.PI/180;
const s = Math.sin(angle), c = Math.cos(angle);
export default {
    camera: {position: [0,-9*s,9*c], facing: [1,0,0, 0,c,-s, 0,s,c]},
    aspect: 1.65,
    values: {kerf: 0.026, tileLift: 0},
    uiParams: {fov: 33, aperture: 0, focalLength: 9, exposure: 0.95, maxBounces: 5},
};
