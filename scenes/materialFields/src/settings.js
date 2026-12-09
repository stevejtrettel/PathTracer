let uiParams = {
    aperture: 0,
    focalLength: 20,
    exposure: 1,
    focusHelp: false,
    fov: 44,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};


//square on to the grid of spheres
let position = [2.0, 4.2, 16.0];

let facing = [
    1, 0, 0,
    0, 1, 0,
    0, 0, 1,
];

let location = { position: position, facing: facing };

export {location};


export const values = {
    polish: 0.25,
    weathering: 0.5,
    heat: 3,
    settle: 1,
    roomLight: 0.8,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
