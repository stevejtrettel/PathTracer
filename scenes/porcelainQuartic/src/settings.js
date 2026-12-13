const a = 22*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
export default {
    camera: {position: [0,8*s,8*c], facing: [1,0,0, 0,c,s, 0,-s,c]},
    aspect: 1.12,
    uiParams: {fov: 32, focalLength: 8, exposure: 1, maxBounces: 6, aimLights: true},
};
