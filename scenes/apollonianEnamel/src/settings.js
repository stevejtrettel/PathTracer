const angle = 34*Math.PI/180;
const s = Math.sin(angle), c = Math.cos(angle);
export default {
    camera: {position: [0,-0.091-4.5*s,4.5*c], facing: [1,0,0, 0,c,-s, 0,s,c]},
    aspect: 1.17,
    uiParams: {fov: 32, aperture: 0, focalLength: 4.5, exposure: 0.91, maxBounces: 5},
};
