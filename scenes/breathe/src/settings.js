let uiParams = {
    aperture: 0.02,
    focalLength: 2.16,
    exposure: 1.0,
    fov: 21,
};

export {uiParams};


let position = [0.0, 0.0, 2.4];

let facing = [
    1.0, 0.0, 0.0,
    0.0, 1.0, 0.0,
    0.0, 0.0, 1.0,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    breath: 0.5,
};

export default {uiParams, location, values};
