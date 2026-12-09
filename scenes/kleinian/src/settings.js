let uiParams = {
    aperture: 0,
    focalLength: 7,
    exposure: 1,
    focusHelp: false,
    fov: 33,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//position = ro - CAMERA_OFFSET(-2,0,6); facing rows = [right | up | -forward]
let position = [7.0, 0.0, -1.0];

let facing = [
    0.7071, 0.0,  0.7071,
    0.0,    1.0,  0.0,
   -0.7071, 0.0,  0.7071,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    kleinR: 1.8,
    kleinI: 1.8,
    detail: 17,
};

export default {uiParams: uiParams, location: location, values: values};
