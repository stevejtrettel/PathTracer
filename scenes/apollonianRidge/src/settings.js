const angle = 59*Math.PI/180;
const s = Math.sin(angle), c = Math.cos(angle);
export default {
    camera: {position: [-0.16,-0.14-2.5*s,0.125+2.5*c], facing: [1,0,0, 0,c,-s, 0,s,c]},
    aspect: 1.85,
    values: {steps:10,kerf:0.026},
    uiParams: {fov: 26, aperture: 0, focalLength: 2.5, exposure: 0.94, maxBounces: 5},
};
