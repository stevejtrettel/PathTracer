// Use the viewing direction of kleinianSeahorse. Shift the lens slightly
// left and up to frame the leading curl and its distant echo in 16:9.
const position = [-1.464951310420919, -0.1543830697572576, -0.582869175333679];
const facing = [
    -0.31091324722381924, 0.2169887915113987, -0.9253450394632206,
    0.7573337390085378, 0.6448205826815526, -0.10327503187890734,
    0.5742613718455742, -0.7329021499977287, -0.3648268629566131,
];

export default {
    camera: {
        facing,
        position: position.map((v,i) => v - 0.09*facing[3*i] + 0.044*facing[3*i+1]),
    },
    aspect: 16/9,
    uiParams: {fov: 33, focusDistance: 1.566, aperture: 0.051, exposure: 1, maxBounces: 8},
};
