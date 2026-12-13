const tilt = 21*Math.PI/180;
const c = Math.cos(tilt), s = Math.sin(tilt);
export default {
    camera:{position:[0,0.64+10*s,10*c], facing:[1,0,0, 0,c,s, 0,-s,c]},
    aspect:2.28,
    uiParams:{fov:29, aperture:0, focalLength:10, maxBounces:9, exposure:1},
};
