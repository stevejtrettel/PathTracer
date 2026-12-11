let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    fov: 43,
};

export {uiParams};


let position = [-1.8, 3.8, 6.6];

let facing = [
     0.9995,  0.0085,  0.0291,
     0.0,     0.9597,  0.2810,
    -0.0303, -0.2809,  0.9593,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    varScale: 3.5,
    sssScatter: 0.926,
    sssDensity: 0.619,
    roomLight: 0.25,
    floorColor: [0.02, 0.02, 0.02],
    wallColor:  [0.02, 0.02, 0.02],
    warmColor:  [0.02, 0.02, 0.02],
    coolColor:  [0.02, 0.02, 0.02],
};

export default {uiParams, location, values};
