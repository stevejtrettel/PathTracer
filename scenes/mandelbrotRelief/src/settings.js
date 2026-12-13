const a = -23*Math.PI/180, e = 58*Math.PI/180;
const ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
export default {
    camera: {
        position: [-0.52+6*sa*ce, -6*ca*ce, 0.26+6*se],
        facing: [ca,-sa*se,sa*ce, sa,ca*se,-ca*ce, 0,ce,se],
    },
    aspect: 1,
    uiParams: {fov: 36, focalLength: 6, aperture: 0, exposure: 1, maxBounces: 5},
};
