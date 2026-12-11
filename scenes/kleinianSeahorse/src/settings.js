let uiParams = {
    aperture: 0.053,
    focalLength: 1.6,
    fov: 41,
    exposure: 1,
    maxBounces: 12,
};

export {uiParams};


let position = [-1.464951310420919, -0.1543830697572576, -0.582869175333679];

let facing = [
    -0.31091324722381924, 0.2169887915113987, -0.9253450394632206,
     0.7573337390085378,  0.6448205826815526, -0.10327503187890734,
     0.5742613718455742, -0.7329021499977287, -0.3648268629566131,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    detail: 70,
    roomLight: 6.0,
    floorColor: [0.55, 0.42, 0.30],
    wallColor:  [0.55, 0.42, 0.30],
    warmColor:  [0.55, 0.42, 0.30],
    coolColor:  [0.55, 0.42, 0.30],
};

export default {uiParams, location, values};
