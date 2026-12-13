const tilt = 16*Math.PI/180;
const c = Math.cos(tilt), s = Math.sin(tilt);
export default {
    camera: {position:[0,1.04+13*s,13*c], facing:[1,0,0, 0,c,s, 0,-s,c]},
    aspect: 2.38,
    uiParams: {fov:32, aperture:0, focalLength:13, exposure:1, maxBounces:6},
};
