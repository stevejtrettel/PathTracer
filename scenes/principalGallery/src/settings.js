const a = 16*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
export default {
    camera: {position: [0,1.26+18*s,18*c], facing: [1,0,0, 0,c,s, 0,-s,c]},
    aspect: 2.35,
    uiParams: {fov: 35, focalLength: 18, exposure: 1, maxBounces: 5, aimLights: true},
};
