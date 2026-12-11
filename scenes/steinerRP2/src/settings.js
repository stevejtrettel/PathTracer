let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    fov: 66,
};

export {uiParams};


let position = [-2.4454448381464263, 2.534207188216917, 1.2825801239226395];

let facing = [
     0.9780607044310328,   0.07803293349364246, -0.193153099219414,
    -0.016784670394058676, 0.9536978640750524,   0.3002976172038682,
     0.2076428021566164,  -0.29046728791540444,  0.9340841618202573,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    sssScatter: 0.877,
    sssDensity: 0.607,
    roomLight: 1.0,
    floorColor: [0.201176, 0.238824, 0.282353],
    wallColor:  [0.201176, 0.238824, 0.282353],
    warmColor:  [0.201176, 0.238824, 0.282353],
    coolColor:  [0.201176, 0.238824, 0.282353],
};

export default {uiParams, location, values};
