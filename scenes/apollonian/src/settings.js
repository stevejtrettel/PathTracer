let uiParams = {
    aperture: 0,
    focalLength: 12,
    exposure: 1,
    fov: 67,
}

export {uiParams};

//position = ro - CAMERA_OFFSET(-2,0,6); facing rows = [right | up | -forward]
let position = [0.6, 2.1, -12.3];

let facing = [
   -0.9761,  0.0671, -0.2063,
    0.0000,  0.9508,  0.3094,
    0.2170,  0.3020, -0.9282,
];

let location = { position: position, facing: facing };

export {location};

export const values = {
    morph: 1.2,
};

export default {uiParams: uiParams, location: location, values: values};
