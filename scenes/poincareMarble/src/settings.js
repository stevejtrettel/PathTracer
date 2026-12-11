let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    fov: 34,
    spectral: false,
    dispersion: 0.2,
    maxBounces: 24,
}

export {uiParams};

//CAMERA_OFFSET (-2,0,6) is added in the shader, so the eye sits at (0, 2.6, 11)
//level with the marble. Place it by eye.
let position = [0, 2.6, 11];

let facing = [1, 0, 0, 0, 1, 0, 0, 0, 1];

let location = { position: position, facing: facing };

export {location};

export const values = {
    coreRadius: 0,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
