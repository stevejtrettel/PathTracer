const yaw = Math.PI/4, pitch = Math.asin(1/Math.sqrt(3));
const s = Math.sin(yaw), c = Math.cos(yaw);
const u = Math.sin(pitch), v = Math.cos(pitch);
export default {
    camera: {
        position: [3*s*v, 3*u, 3*c*v],
        facing: [c,-s*u,s*v, 0,v,u, -s,-c*u,c*v],
    },
    aspect: 1,
    uiParams: {fov: 33, aperture: 0, focalLength: 3, exposure: 1, maxBounces: 5},
};
