import seahorse from '../../kleinianSeahorse/src/settings.js';

// Keep the original seahorse viewing direction. Shift the lens slightly
// left and up to frame the leading curl and its distant echo in 16:9.
const {position, facing} = seahorse.camera;
export default {
    camera: {
        facing,
        position: position.map((v,i) => v - 0.09*facing[3*i] + 0.044*facing[3*i+1]),
    },
    aspect: 16/9,
    uiParams: {fov: 33, focalLength: 1.566, aperture: 0.051, exposure: 1, maxBounces: 8},
};
