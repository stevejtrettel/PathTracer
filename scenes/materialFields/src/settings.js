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


export const params = [
    { name: 'roomLight', label: 'Room Light', min: 0, max: 2, step: 0.01, value: 0.8 },
];

export default {uiParams: uiParams, location: location, params: params};
