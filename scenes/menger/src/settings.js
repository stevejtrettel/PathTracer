const yaw = 0.56, pitch = 0.39;
const s = Math.sin(yaw), c = Math.cos(yaw);
const u = Math.sin(pitch), v = Math.cos(pitch);
export default {
    camera: {
        position: [17*s*v, 17*u, 17*c*v],
        facing: [c,-s*u,s*v, 0,v,u, -s,-c*u,c*v],
    },
    aspect: 1,
    uiParams: {fov: 32, aperture: 0, focalLength: 17, exposure: 1, maxBounces: 5},
};
