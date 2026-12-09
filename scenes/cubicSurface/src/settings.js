let uiParams = {
    aperture: 0,
    focalLength: 14.92,
    exposure: 1,
    focusHelp: false,
    fov: 66,
    spectral: false,
    dispersion: 0.2,
    maxBounces: 12,
    scratch1: 0.5,
    scratch2: 0.5,
    scratch3: 0.5,
    scratch4: 0.5,
}

export {uiParams};

//carried over from the legacy scene: CAMERA_OFFSET (-2,0,6) is added in the
//shader, so this puts the eye at (0, 1, 11) looking down -z at the surface,
//which sits at the origin inside a radius-2 ball
let position = [2, 1, 5];

let facing = [1, 0, 0, 0, 1, 0, 0, 0, 1];

let location = { position: position, facing: facing };

export {location};

export const values = {
    lineRadius: 0.02,
    ringRadius: 0.01,
    shellDepth: 0.02,
    roomLight: 0.5,
    floorColor: [0.1006, 0.1194, 0.1412],
    warmColor: [0.1006, 0.1194, 0.1412],
    coolColor: [0.1006, 0.1194, 0.1412],
    wallColor: [0.1006, 0.1194, 0.1412],
};

export default {uiParams: uiParams, location: location, values: values};
