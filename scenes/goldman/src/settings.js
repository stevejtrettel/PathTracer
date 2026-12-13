// Look down the threefold axis when the four boundary traces agree.
const a = 1/Math.sqrt(2), b = 1/Math.sqrt(6), c = 1/Math.sqrt(3);
export default {
    camera: {
        position: [17*c,17*c,17*c],
        facing: [a,-b,c, 0,2*b,c, -a,-b,c],
    },
    aspect: 1,
    uiParams: {fov: 37, focalLength: 17, aperture: 0, exposure: 1, maxBounces: 6},
};
